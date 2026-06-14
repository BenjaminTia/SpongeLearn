import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ jobId: string }> }
) {
  const { jobId } = await params;

  const job = await prisma.parseJob.findUnique({
    where: { id: jobId },
    include: { document: { select: { title: true, status: true, progress: true } } },
  });

  if (!job) {
    return NextResponse.json({ error: "Job not found" }, { status: 404 });
  }

  return NextResponse.json({
    jobId: job.id,
    stage: job.stage,
    status: job.status,
    error: job.error,
    documentTitle: job.document.title,
    documentStatus: job.document.status,
    documentProgress: job.document.progress,
  });
}
