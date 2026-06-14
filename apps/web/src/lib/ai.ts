import { NotePageContentSchema } from "@spongelearn/shared";
import type { NotePageContent, DifficultyLevel, UserSettings, TutorQuestion, TutorAnswer } from "@spongelearn/shared";
import { prisma, LOCAL_USER_ID } from "./db";

// ========================
// AI Provider Configuration
// ========================

interface AIConfig {
  provider: string;
  apiKey: string;
  model: string;
  baseUrl: string;
}

/** Global override — set via user settings in DB, falls back to env vars. */
let userApiKeyOverride: string | null = null;
let userProviderOverride: string | null = null;
let userModelOverride: string | null = null;

export function setUserAIConfig(provider?: string, apiKey?: string, model?: string) {
  if (apiKey) userApiKeyOverride = apiKey;
  if (provider) userProviderOverride = provider;
  if (model) userModelOverride = model;
}

export async function loadUserAIConfig() {
  try {
    const user = await prisma.user.findUnique({
      where: { id: LOCAL_USER_ID },
      select: { settings: true },
    });
    const s = (user?.settings as any) || {};
    if (s.aiApiKey) userApiKeyOverride = s.aiApiKey;
    if (s.aiProvider) userProviderOverride = s.aiProvider;
    if (s.aiModel) userModelOverride = s.aiModel;
  } catch {}
}

function getAIConfig(): AIConfig {
  const provider = userProviderOverride || process.env.AI_PROVIDER || "openai";
  const apiKey = userApiKeyOverride || process.env.AI_API_KEY || "";
  const model = userModelOverride || process.env.AI_MODEL || "gpt-4.1-mini";

  let baseUrl = process.env.AI_BASE_URL || "https://api.openai.com/v1";

  // Auto-detect base URLs for known providers
  if (!process.env.AI_BASE_URL) {
    if (provider === "deepseek") baseUrl = "https://api.deepseek.com/v1";
    else if (provider === "claude") baseUrl = "https://api.anthropic.com/v1";
    else if (provider === "gemini") baseUrl = "https://generativelanguage.googleapis.com/v1beta";
  }

  return { provider, apiKey, model, baseUrl };
}

// ========================
// AI Call (non-streaming)
// ========================

async function callAI(systemPrompt: string, userPrompt: string, jsonMode = true): Promise<string> {
  const config = getAIConfig();

  const body: any = {
    model: config.model,
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
    temperature: 0.3,
    max_tokens: 16000,
  };

  if (jsonMode) {
    body.response_format = { type: "json_object" };
  }

  const response = await fetch(`${config.baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`AI API error: ${response.status} - ${errorText}`);
  }

  const data = await response.json();
  const content = data.choices?.[0]?.message?.content;

  if (!content) {
    throw new Error("No content in AI response");
  }

  return content;
}

// ========================
// Prompt Registry
// ========================

export const PROMPTS = {
  outlineSystem: `You are an expert educational content architect. Your job is to analyze a document and produce a structured outline of its contents, organized as a hierarchical tree.

Follow these rules:
1. Identify parts, chapters, sections, and subsections.
2. For slides, group related slides together.
3. Preserve the original document's logical structure.
4. Output valid JSON only.

Output format:
{
  "title": "Document Title",
  "outline": [
    {
      "title": "Chapter/Section Title",
      "nodeType": "chapter",
      "orderIndex": 0,
      "sourceRef": "Chapter 1 or page 1-10",
      "children": [
        {
          "title": "Section Title",
          "nodeType": "section",
          "orderIndex": 0,
          "sourceRef": "page 1-3"
        }
      ]
    }
  ]
}`,

  outlineUser: (content: string) => `Here is the content of a document. Create a hierarchical outline that captures every major section and subsection:

${content.slice(0, 15000)}

Return ONLY valid JSON.`,

  conceptsSystem: `You are an expert at identifying and extracting key concepts from educational material. Your job is to read a document section, identify ALL distinct concepts, and determine prerequisite relationships between them.

Follow these rules:
1. Extract every distinct concept - do not skip any.
2. Concepts should be specific, not vague (e.g., "The Chain Rule for partial derivatives" not just "Derivatives").
3. Identify which concepts must be understood first (prerequisites).
4. Rate each concept difficulty: beginner, standard, or advanced.
5. Include source references for each concept.
6. Order concepts from foundational to advanced.

Output format:
{
  "concepts": [
    {
      "title": "Concept Name",
      "description": "One sentence description",
      "difficulty": "beginner | standard | advanced",
      "prerequisites": ["Concept that must be known first"],
      "sourceRefs": [{"chapter": "...", "section": "...", "pageOrSlide": "..."}],
      "orderIndex": 0
    }
  ]
}`,

  conceptsUser: (content: string, outline: string) => `Based on this document content and its outline, extract ALL key concepts and their prerequisite relationships.

DOCUMENT OUTLINE:
${outline}

CONTENT:
${content.slice(0, 12000)}

Return ONLY valid JSON with the concepts array.`,

  noteSystem: `You are a master educator who creates comprehensive learning materials using pedagogical best practices. You create Cornell-style notes, Feynman explanations, analogies, examples, and practice items.

CRITICAL RULES:
- Assume the learner knows NOTHING about this concept.
- Define all jargon immediately when first introduced.
- Start with intuition before formalism.
- Build layer by layer, from simple to advanced.
- Use analogies generously - clearly state where each analogy works and where it breaks.
- Use concrete examples before general principles.
- Include common misconceptions and confusion points.
- Ask the learner to teach back in their own words.
- Create recall questions that test genuine understanding, not memorization.
- Create practice problems that build from easy to hard.
- Provide full worked solutions with step-by-step reasoning.

For EVERY concept, generate a COMPLETE note page with ALL sections below.

Output format:
{
  "title": "Concept Title",
  "difficulty": "beginner | standard | advanced",
  "prerequisites": [{"title": "...", "whyNeeded": "..."}],
  "cornell": {
    "cues": ["Key term 1", "Trigger question 1", "Active recall prompt 1", "What should I be able to explain: ..."],
    "notes": [
      {"heading": "Plain-Language Explanation", "content": "..."},
      {"heading": "Why This Matters", "content": "..."},
      {"heading": "Core Definition", "content": "..."},
      {"heading": "Step-by-Step Breakdown", "content": "..."},
      {"heading": "Key Relationships", "content": "..."},
      {"heading": "Practical Applications", "content": "..."}
    ],
    "summary": "3-7 sentence concise summary connecting to the bigger picture."
  },
  "feynman": {
    "simpleExplanation": "Explain as if to a complete beginner with zero background knowledge.",
    "teachBackPrompt": "Prompt asking the learner to explain this concept back.",
    "gapsToWatch": ["Common gap in understanding 1", "Common gap 2"]
  },
  "analogies": [
    {"analogy": "...", "mapping": "How the analogy maps to the concept", "limitation": "Where the analogy breaks down"}
  ],
  "examples": [
    {"level": "simple", "example": "A basic example anyone can follow"},
    {"level": "intermediate", "example": "A more realistic example"},
    {"level": "advanced", "example": "A complex, nuanced example"}
  ],
  "misconceptions": ["Common misconception 1 with why it's wrong", "Common misconception 2"],
  "recallQuestions": ["Question that tests deep understanding", "Question that requires synthesis"],
  "quizQuestions": [
    {
      "question": "Multiple choice question",
      "type": "mcq",
      "options": ["A) ...", "B) ...", "C) ...", "D) ..."],
      "answer": "B) ...",
      "explanation": "Why this is correct and why others are wrong"
    },
    {
      "question": "Short answer question",
      "type": "short_answer",
      "answer": "The expected answer",
      "explanation": "Detailed reasoning"
    }
  ],
  "practiceProblems": [
    {
      "problem": "Problem statement",
      "hint": "A helpful hint without giving away the answer",
      "solutionSteps": ["Step 1: ...", "Step 2: ...", "Step 3: ..."],
      "finalAnswer": "The complete solution"
    }
  ],
  "sourceRefs": [{"chapter": "...", "section": "...", "pageOrSlide": "..."}]
}`,

  noteUser: (concept: string, context: string, difficulty: string, settings: string) => `Create a COMPLETE learning note page for this concept.

CONCEPT: ${concept}
DIFFICULTY LEVEL: ${difficulty}
USER PREFERENCES: ${settings}

SOURCE CONTEXT:
${context.slice(0, 8000)}

Generate EVERY section listed in the system prompt. Be thorough and educational. Return ONLY valid JSON.`,

  flashcardSystem: `You create high-quality flashcards for spaced repetition learning. Each flashcard should test genuine understanding, not rote memorization.

Rules:
- Front: a clear question or prompt
- Back: a concise, accurate answer
- Cover definitions, relationships, applications, and edge cases
- Vary difficulty: easy, standard, hard
- Avoid trivial cards that test only memorization

Output format:
{
  "flashcards": [
    {
      "front": "Question or prompt",
      "back": "Answer or explanation",
      "difficulty": "standard"
    }
  ]
}`,

  flashcardUser: (notes: string) => `Create flashcards from these learning notes. Generate at least 8-15 cards that cover the key ideas deeply:

${notes.slice(0, 10000)}

Return ONLY valid JSON.`,

  quizSystem: `You create comprehensive quizzes to test understanding. Include a mix of multiple choice and short answer questions.

Rules:
- Test conceptual understanding, not just recall
- Include application questions that use the concept in new contexts
- Provide detailed explanations for every answer
- Distractors for MCQs should be plausible but clearly wrong upon reflection

Output format:
{
  "title": "Quiz Title",
  "description": "Brief quiz description",
  "questions": [
    {
      "question": "Question text",
      "type": "mcq",
      "options": ["A) ...", "B) ...", "C) ...", "D) ..."],
      "answer": "B) ...",
      "explanation": "Clear explanation"
    }
  ]
}`,

  quizUser: (notes: string, conceptCount: number) => `Create a quiz with ${Math.min(conceptCount * 2, 20)} questions covering these concepts:

${notes.slice(0, 12000)}

Return ONLY valid JSON.`,
};

// ========================
// Generation Functions
// ========================

export async function generateOutline(content: string): Promise<any> {
  const response = await callAI(PROMPTS.outlineSystem, PROMPTS.outlineUser(content));
  return JSON.parse(response);
}

export async function generateConcepts(content: string, outline: string): Promise<any> {
  const response = await callAI(PROMPTS.conceptsSystem, PROMPTS.conceptsUser(content, outline));
  return JSON.parse(response);
}

export async function generateNotePage(
  concept: string,
  context: string,
  difficulty: DifficultyLevel,
  settings: UserSettings
): Promise<NotePageContent> {
  const settingsStr = JSON.stringify(settings);
  const response = await callAI(
    PROMPTS.noteSystem,
    PROMPTS.noteUser(concept, context, difficulty, settingsStr)
  );
  const parsed = JSON.parse(response);
  return NotePageContentSchema.parse(parsed);
}

export async function generateFlashcards(notesContent: string): Promise<any> {
  const response = await callAI(PROMPTS.flashcardSystem, PROMPTS.flashcardUser(notesContent));
  return JSON.parse(response);
}

export async function generateQuiz(notesContent: string, conceptCount: number): Promise<any> {
  const response = await callAI(PROMPTS.quizSystem, PROMPTS.quizUser(notesContent, conceptCount));
  return JSON.parse(response);
}

export async function generateTutorAnswer(
  question: TutorQuestion,
  documentContext: string,
  difficulty: DifficultyLevel
): Promise<TutorAnswer> {
  const systemPrompt = `You are a knowledgeable tutor grounded in the provided document. Answer questions based ONLY on the source material. 

Rules:
- Stay strictly grounded in the provided content.
- If the source does not contain the answer, say so clearly.
- Provide both a simple and an advanced explanation.
- Cite source sections where relevant.
- List related concepts from the document.

Output format:
{
  "answer": "Concise accurate answer",
  "simpleExplanation": "Explanation for beginners",
  "advancedExplanation": "Deeper explanation with nuances",
  "sourceRefs": [{"chapter": "...", "section": "..."}],
  "relatedConcepts": ["Concept 1", "Concept 2"]
}`;

  const userPrompt = `Question: ${question.question}
Difficulty preference: ${difficulty}

Document context:
${documentContext.slice(0, 10000)}

Return ONLY valid JSON.`;

  const response = await callAI(systemPrompt, userPrompt);
  return JSON.parse(response);
}
