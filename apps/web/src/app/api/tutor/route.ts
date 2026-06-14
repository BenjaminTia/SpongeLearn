import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { generateTutorAnswer } from "@/lib/ai";

export async function POST(req: Request) {
  try {
    const { documentId, question, difficulty } = await req.json();

    if (!documentId || !question) {
      return NextResponse.json({ error: "Document ID and question required." }, { status: 400 });
    }

    const doc = await prisma.document.findUnique({
      where: { id: documentId },
      include: {
        parsedBlocks: { orderBy: { orderIndex: "asc" } },
        notePages: { include: { sections: true }, orderBy: { orderIndex: "asc" } },
      },
    });

    if (!doc) {
      return NextResponse.json({ error: "Document not found." }, { status: 404 });
    }

    const context = doc.parsedBlocks.map((b) => b.content).join("\n\n");
    const answer = await generateTutorAnswer(
      { documentId, question, difficulty: difficulty || "standard" },
      context,
      difficulty || "standard"
    );

    return NextResponse.json(answer);
  } catch (error) {
    console.error("Tutor error:", error);
    return NextResponse.json({ error: "Failed to get answer." }, { status: 500 });
  }
}
