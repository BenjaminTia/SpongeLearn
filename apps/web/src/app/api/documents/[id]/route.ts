import { NextResponse } from "next/server";
import { prisma, LOCAL_USER_ID, ensureLocalUser } from "@/lib/db";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  await ensureLocalUser();

  const doc = await prisma.document.findFirst({
    where: { id, userId: LOCAL_USER_ID },
    include: {
      concepts: true,
      notePages: { orderBy: { orderIndex: "asc" } },
      flashcards: { orderBy: { createdAt: "desc" } },
      quizzes: { include: { questions: { orderBy: { orderIndex: "asc" } } } },
      parsedBlocks: { orderBy: { orderIndex: "asc" }, take: 100 },
    },
  });

  if (!doc) {
    return NextResponse.json({ error: "Document not found" }, { status: 404 });
  }

  return NextResponse.json(doc);
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  await prisma.document.deleteMany({
    where: { id, userId: LOCAL_USER_ID },
  });

  return NextResponse.json({ success: true });
}
