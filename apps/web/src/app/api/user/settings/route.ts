import { NextResponse } from "next/server";
import { prisma, LOCAL_USER_ID, ensureLocalUser } from "@/lib/db";
import { loadUserAIConfig } from "@/lib/ai";

export async function GET() {
  await ensureLocalUser();

  const user = await prisma.user.findUnique({
    where: { id: LOCAL_USER_ID },
    select: { id: true, name: true, email: true, avatarUrl: true, settings: true },
  });

  return NextResponse.json(user);
}

export async function PUT(req: Request) {
  await ensureLocalUser();

  const body = await req.json();

  await prisma.user.update({
    where: { id: LOCAL_USER_ID },
    data: { settings: body },
  });

  // Reload AI config with the new settings (for server-side pipeline)
  if (body.aiApiKey || body.aiProvider || body.aiModel) {
    try {
      await loadUserAIConfig();
    } catch {}
  }

  return NextResponse.json({ success: true });
}
