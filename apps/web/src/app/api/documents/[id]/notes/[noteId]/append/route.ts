import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string; noteId: string }> }
) {
  const { id, noteId } = await params;

  try {
    const { question, answer } = await req.json();

    if (!question || !answer) {
      return NextResponse.json({ error: "Question and answer required." }, { status: 400 });
    }

    // Find the note page
    const notePage = await prisma.notePage.findFirst({
      where: { id: noteId, documentId: id },
    });

    if (!notePage) {
      return NextResponse.json({ error: "Note page not found." }, { status: 404 });
    }

    // Get current max orderIndex for sections
    const lastSection = await prisma.noteSection.findFirst({
      where: { notePageId: noteId },
      orderBy: { orderIndex: "desc" },
    });
    const nextOrder = (lastSection?.orderIndex ?? 0) + 1;

    // Create a new section with the tutor Q&A
    const section = await prisma.noteSection.create({
      data: {
        notePageId: noteId,
        sectionType: "tutor_qa",
        heading: `Q: ${question.slice(0, 200)}`,
        content: `**Student asked:** ${question}\n\n**Tutor answered:** ${answer}`,
        orderIndex: nextOrder,
      },
    });

    // Also update the note page content JSON to include this Q&A
    const content = (notePage.content as any) || {};
    const tutorQAs = content._tutorQAs || [];
    tutorQAs.push({
      question,
      answer,
      timestamp: new Date().toISOString(),
    });

    await prisma.notePage.update({
      where: { id: noteId },
      data: {
        content: { ...content, _tutorQAs: tutorQAs },
      },
    });

    return NextResponse.json({ success: true, sectionId: section.id }, { status: 201 });
  } catch (error: any) {
    console.error("Save tutor QA error:", error);
    return NextResponse.json(
      { error: "Failed to save to notes." },
      { status: 500 }
    );
  }
}
