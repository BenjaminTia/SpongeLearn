import { NextResponse } from "next/server";
import { prisma, LOCAL_USER_ID, ensureLocalUser } from "@/lib/db";
import { processDocument } from "@/lib/pipeline";

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  await ensureLocalUser();

  const doc = await prisma.document.findFirst({
    where: { id, userId: LOCAL_USER_ID },
  });

  if (!doc) {
    return NextResponse.json({ error: "Document not found" }, { status: 404 });
  }

  if (doc.status === "generating" || doc.status === "outline" || doc.status === "parsing") {
    return NextResponse.json({ status: "already_processing", documentId: id });
  }

  processDocument(id).catch((err) => {
    console.error(`Processing failed for document ${id}:`, err);
  });

  return NextResponse.json({ status: "processing_started", documentId: id });
}

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const doc = await prisma.document.findFirst({
    where: { id },
    select: {
      id: true,
      status: true,
      progress: true,
      errorMessage: true,
      title: true,
      notePages: { select: { id: true } },
      concepts: { select: { id: true } },
      flashcards: { select: { id: true } },
    },
  });

  if (!doc) {
    return NextResponse.json({ error: "Document not found" }, { status: 404 });
  }

  return NextResponse.json({
    documentId: doc.id,
    title: doc.title,
    status: doc.status,
    progress: doc.progress,
    error: doc.errorMessage,
    noteCount: doc.notePages.length,
    conceptCount: doc.concepts.length,
    flashcardCount: doc.flashcards.length,
  });
}
