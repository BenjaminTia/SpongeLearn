import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string; noteId: string }> }
) {
  const { id, noteId } = await params;

  const notePage = await prisma.notePage.findFirst({
    where: { id: noteId, documentId: id },
    include: {
      sections: { orderBy: { orderIndex: "asc" } },
      flashcards: true,
      quizQuestions: { orderBy: { orderIndex: "asc" } },
      practiceProblems: { orderBy: { orderIndex: "asc" } },
      concept: true,
    },
  });

  if (!notePage) {
    return NextResponse.json({ error: "Note page not found" }, { status: 404 });
  }

  return NextResponse.json(notePage);
}
