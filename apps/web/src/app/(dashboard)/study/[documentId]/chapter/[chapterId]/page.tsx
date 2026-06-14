import { redirect } from "next/navigation";

export default function ChapterPage({
  params,
}: {
  params: Promise<{ documentId: string; chapterId: string }>;
}) {
  // Chapters redirect to their first concept page or the overview
  // For MVP, redirect to document overview
  return redirect(`/study/${(params as any)?.documentId || ""}/overview`);
}
