import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const notePages = await prisma.notePage.findMany({
    where: { documentId: id },
    include: {
      sections: { orderBy: { orderIndex: "asc" } },
      flashcards: true,
      quizQuestions: true,
      practiceProblems: { orderBy: { orderIndex: "asc" } },
    },
    orderBy: { orderIndex: "asc" },
  });

  return NextResponse.json(notePages);
}
