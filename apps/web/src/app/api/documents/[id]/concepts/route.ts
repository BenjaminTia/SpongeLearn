import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const concepts = await prisma.concept.findMany({
    where: { documentId: id },
    include: {
      prerequisites: { include: { prerequisite: true } },
      dependents: { include: { dependent: true } },
    },
    orderBy: { orderIndex: "asc" },
  });

  return NextResponse.json(concepts);
}
