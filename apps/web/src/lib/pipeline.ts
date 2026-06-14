import { prisma } from "./db";
import { parseFile } from "./parser";
import {
  generateOutline,
  generateConcepts,
  generateNotePage,
  generateFlashcards,
  generateQuiz,
  setUserAIConfig,
} from "./ai";
import type { UserSettings } from "@spongelearn/shared";
import { defaultUserSettings } from "@spongelearn/shared";

/**
 * Full document processing pipeline.
 * Stages: parse → outline → concepts → notes → retention → complete
 */
export async function processDocument(documentId: string): Promise<void> {
  const doc = await prisma.document.findUnique({ where: { id: documentId } });
  if (!doc) throw new Error("Document not found");

  const user = await prisma.user.findUnique({
    where: { id: doc.userId },
    select: { settings: true },
  });
  const settings: UserSettings = {
    ...defaultUserSettings,
    ...((user?.settings as any) || {}),
  };

  // Apply user's API key for AI calls
  const userSettings = (user?.settings as any) || {};
  setUserAIConfig(
    userSettings.aiProvider || undefined,
    userSettings.aiApiKey || undefined,
    userSettings.aiModel || undefined
  );

  try {
    // Stage 1: Parse
    await updateDoc(documentId, "parsing", 5);
    const filePath = `${process.cwd()}/public${doc.fileKey}`;
    const fullText = await parseFile(filePath, doc.sourceType);
    
    // Store parsed blocks
    const chunks = chunkText(fullText);
    for (let i = 0; i < chunks.length; i++) {
      await prisma.parsedBlock.create({
        data: {
          documentId,
          blockType: "paragraph",
          content: chunks[i],
          orderIndex: i,
        },
      });
    }
    await updateDoc(documentId, "parsing", 20);

    // Stage 2: Outline
    await updateDoc(documentId, "outline", 25);
    const outlineResult = await retryAI(() => generateOutline(fullText));
    await storeOutline(documentId, outlineResult.outline || [], null);
    await updateDoc(documentId, "outline", 40);

    // Stage 3: Concepts
    await updateDoc(documentId, "generating", 45);
    const outlineJson = JSON.stringify(outlineResult);
    const conceptsResult = await retryAI(() =>
      generateConcepts(fullText, outlineJson)
    );
    const conceptList = conceptsResult.concepts || [];
    
    const conceptRecords: Record<string, string> = {};
    for (let i = 0; i < conceptList.length; i++) {
      const c = conceptList[i];
      const record = await prisma.concept.create({
        data: {
          documentId,
          title: c.title,
          description: c.description || "",
          difficulty: c.difficulty || "standard",
          orderIndex: c.orderIndex ?? i,
          sourceRefs: c.sourceRefs || [],
        },
      });
      conceptRecords[c.title] = record.id;
    }
    await updateDoc(documentId, "generating", 55);

    // Create prerequisite edges
    for (let i = 0; i < conceptList.length; i++) {
      const c = conceptList[i];
      const prereqs = c.prerequisites || [];
      for (const prereqTitle of prereqs) {
        const prereqId = conceptRecords[prereqTitle];
        if (prereqId && conceptRecords[c.title]) {
          await prisma.conceptEdge.create({
            data: {
              prerequisiteId: prereqId,
              dependentId: conceptRecords[c.title],
              whyNeeded: `Understanding "${prereqTitle}" is foundational to "${c.title}"`,
            },
          }).catch(() => {}); // Ignore duplicates
        }
      }
    }

    // Stage 4: Generate note pages
    await updateDoc(documentId, "generating", 60);
    const totalConcepts = conceptList.length;
    
    for (let i = 0; i < totalConcepts; i++) {
      const c = conceptList[i];
      const progress = 60 + Math.round((i / Math.max(totalConcepts, 1)) * 25);
      await updateDoc(documentId, "generating", progress);

      try {
        const noteContent = await retryAI(() =>
          generateNotePage(
            c.title,
            fullText,
            c.difficulty || "standard",
            settings
          )
        );

        // Store note page
        const notePage = await prisma.notePage.create({
          data: {
            documentId,
            conceptId: conceptRecords[c.title] || null,
            title: noteContent.title || c.title,
            difficulty: noteContent.difficulty || c.difficulty || "standard",
            orderIndex: i,
            content: noteContent as any,
            sourceRefs: (noteContent as any).sourceRefs || c.sourceRefs || [],
          },
        });

        // Create note sections for display
        if (noteContent.cornell?.cues) {
          await prisma.noteSection.create({
            data: {
              notePageId: notePage.id,
              sectionType: "cornell_cues",
              content: JSON.stringify(noteContent.cornell.cues),
              orderIndex: 0,
            },
          });
        }
        if (noteContent.cornell?.summary) {
          await prisma.noteSection.create({
            data: {
              notePageId: notePage.id,
              sectionType: "summary",
              heading: "Summary",
              content: noteContent.cornell.summary,
              orderIndex: 1,
            },
          });
        }
        if (noteContent.feynman?.simpleExplanation) {
          await prisma.noteSection.create({
            data: {
              notePageId: notePage.id,
              sectionType: "feynman",
              heading: "Simple Explanation",
              content: noteContent.feynman.simpleExplanation,
              orderIndex: 2,
            },
          });
        }

        // Create per-concept flashcards
        const conceptNotesStr = JSON.stringify(noteContent);
        if (conceptNotesStr.length > 100) {
          try {
            const fcResult = await retryAI(() =>
              generateFlashcards(conceptNotesStr)
            );
            const cards = fcResult.flashcards || [];
            for (const card of cards.slice(0, 5)) {
              await prisma.flashcard.create({
                data: {
                  documentId,
                  notePageId: notePage.id,
                  conceptId: conceptRecords[c.title] || null,
                  front: card.front,
                  back: card.back,
                  difficulty: card.difficulty || "standard",
                },
              });
            }
          } catch {}
        }
      } catch (err) {
        console.error(`Failed to generate note for "${c.title}":`, err);
      }
    }

    // Stage 5: Generate comprehensive quiz
    await updateDoc(documentId, "generating", 90);
    try {
      const allNotes = await prisma.notePage.findMany({
        where: { documentId },
        select: { content: true },
      });
      const notesStr = JSON.stringify(allNotes.map((n) => n.content));

      const quizResult = await retryAI(() =>
        generateQuiz(notesStr, totalConcepts)
      );

      const quiz = await prisma.quiz.create({
        data: {
          documentId,
          title: quizResult.title || "Comprehensive Quiz",
          description: quizResult.description || "",
        },
      });

      const questions = quizResult.questions || [];
      for (let i = 0; i < questions.length; i++) {
        const q = questions[i];
        await prisma.quizQuestion.create({
          data: {
            quizId: quiz.id,
            question: q.question,
            questionType: q.type || "mcq",
            options: q.options || null,
            answer: q.answer,
            explanation: q.explanation || "",
            orderIndex: i,
          },
        });
      }
    } catch (err) {
      console.error("Failed to generate quiz:", err);
    }

    await updateDoc(documentId, "ready", 100);
  } catch (error: any) {
    console.error("Pipeline error:", error);
    await prisma.document.update({
      where: { id: documentId },
      data: {
        status: "error",
        errorMessage: error.message || "Processing failed",
      },
    });
    throw error;
  }
}

// ========================
// Helpers
// ========================

async function updateDoc(id: string, status: string, progress: number) {
  await prisma.document.update({
    where: { id },
    data: { status, progress },
  });
}

function chunkText(text: string, maxLen = 5000): string[] {
  const chunks: string[] = [];
  for (let i = 0; i < text.length; i += maxLen) {
    chunks.push(text.slice(i, i + maxLen));
  }
  return chunks;
}

async function retryAI<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error: any) {
      if (attempt === maxRetries) throw error;
      console.warn(`AI call failed (attempt ${attempt + 1}), retrying...`);
      await new Promise((r) => setTimeout(r, 2000));
    }
  }
  throw new Error("AI call failed after retries");
}

async function storeOutline(
  documentId: string,
  nodes: any[],
  parentId: string | null
): Promise<void> {
  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i];
    const record = await prisma.outlineNode.create({
      data: {
        documentId,
        parentId,
        title: node.title || "Untitled",
        nodeType: node.nodeType || "section",
        orderIndex: node.orderIndex ?? i,
        sourceRef: node.sourceRef || "",
      },
    });
    if (node.children?.length) {
      await storeOutline(documentId, node.children, record.id);
    }
  }
}
