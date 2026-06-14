import { NextResponse } from "next/server";
import { prisma, LOCAL_USER_ID, ensureLocalUser } from "@/lib/db";

export async function GET() {
  await ensureLocalUser();

  const documents = await prisma.document.findMany({
    where: { userId: LOCAL_USER_ID },
    include: {
      concepts: { select: { id: true } },
      notePages: { select: { id: true } },
      flashcards: { select: { id: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(
    documents.map((d) => ({
      id: d.id,
      title: d.title,
      sourceType: d.sourceType,
      status: d.status,
      progress: d.progress,
      pageCount: d.pageCount,
      createdAt: d.createdAt.toISOString(),
      conceptCount: d.concepts.length,
      noteCount: d.notePages.length,
      flashcardCount: d.flashcards.length,
    }))
  );
}
