import { NextResponse } from "next/server";
import { prisma, LOCAL_USER_ID, ensureLocalUser } from "@/lib/db";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  await ensureLocalUser();

  const outline = await prisma.outlineNode.findMany({
    where: { documentId: id },
    orderBy: { orderIndex: "asc" },
  });

  const nodes = outline.map((n) => ({ ...n, children: [] as any[] }));
  const byParent = new Map<string, any[]>();

  for (const node of nodes) {
    const parentId = (node as any).parentId || "__root__";
    if (!byParent.has(parentId)) byParent.set(parentId, []);
    byParent.get(parentId)!.push(node);
  }

  const root = byParent.get("__root__") || [];

  function attachChildren(list: any[]) {
    for (const node of list) {
      node.children = byParent.get(node.id) || [];
      attachChildren(node.children);
    }
  }
  attachChildren(root);

  return NextResponse.json(root);
}
