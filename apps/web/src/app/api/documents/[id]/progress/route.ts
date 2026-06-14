import { NextResponse } from "next/server";
import { prisma, LOCAL_USER_ID, ensureLocalUser } from "@/lib/db";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  await ensureLocalUser();

  const progress = await prisma.userProgress.findMany({
    where: { userId: LOCAL_USER_ID, documentId: id },
  });

  const totalNotes = await prisma.notePage.count({ where: { documentId: id } });
  const completed = progress.filter((p) => p.status === "completed" || p.status === "mastered").length;
  const mastered = progress.filter((p) => p.status === "mastered").length;

  return NextResponse.json({
    totalPages: totalNotes,
    completedPages: completed,
    masteredPages: mastered,
    percentComplete: totalNotes > 0 ? Math.round((completed / totalNotes) * 100) : 0,
  });
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  await ensureLocalUser();

  const body = await req.json();
  const { notePageId, status, confidence } = body;

  const progress = await prisma.userProgress.upsert({
    where: {
      userId_documentId_notePageId: {
        userId: LOCAL_USER_ID,
        documentId: id,
        notePageId: notePageId || "__general__",
      },
    },
    create: {
      userId: LOCAL_USER_ID,
      documentId: id,
      notePageId: notePageId || "__general__",
      status: status || "in_progress",
      confidence: confidence || 0,
      lastStudied: new Date(),
    },
    update: {
      status: status || "in_progress",
      confidence: confidence || 0,
      lastStudied: new Date(),
    },
  });

  return NextResponse.json(progress);
}
