import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const body = await _req.json().catch(() => ({}));
  const scope = body.scope || "all";

  // Reset progress
  await prisma.userProgress.deleteMany({ where: { documentId: id } });

  // Delete existing generated content
  if (scope === "all") {
    await prisma.practiceProblem.deleteMany({ where: { notePage: { documentId: id } } });
    await prisma.quizQuestion.deleteMany({ where: { quiz: { documentId: id } } });
    await prisma.quiz.deleteMany({ where: { documentId: id } });
    await prisma.flashcard.deleteMany({ where: { documentId: id } });
    await prisma.noteSection.deleteMany({ where: { notePage: { documentId: id } } });
    await prisma.notePage.deleteMany({ where: { documentId: id } });
    await prisma.conceptEdge.deleteMany({ where: { prerequisite: { documentId: id } } });
    await prisma.concept.deleteMany({ where: { documentId: id } });
    await prisma.outlineNode.deleteMany({ where: { documentId: id } });
  }

  // Update document status
  await prisma.document.update({
    where: { id },
    data: { status: "uploaded", progress: 0 },
  });

  // Create new parse job
  await prisma.parseJob.create({
    data: { documentId: id, stage: "parsing", status: "pending" },
  });

  return NextResponse.json({ documentId: id });
}
