import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

/** Hardcoded local user ID — no auth needed for local-only use. */
export const LOCAL_USER_ID = "local-user-001";

/** Ensure the local user exists. Call once at startup. */
export async function ensureLocalUser() {
  const existing = await prisma.user.findUnique({ where: { id: LOCAL_USER_ID } });
  if (!existing) {
    await prisma.user.create({
      data: {
        id: LOCAL_USER_ID,
        email: "local@spongelearn.local",
        name: "Local User",
        settings: {
          stylePreference: "comprehensive",
          difficultyPreference: "standard",
          analogyPreference: "more",
          examplePreference: "more_examples",
          studyGoal: "deep_understanding",
          darkMode: "system",
        },
      },
    });
  }
}
