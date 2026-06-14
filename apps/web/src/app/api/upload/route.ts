import { NextResponse } from "next/server";
import { prisma, LOCAL_USER_ID, ensureLocalUser } from "@/lib/db";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import { processDocument } from "@/lib/pipeline";

const ALLOWED_TYPES = [
  "application/pdf",
  "application/epub+zip",
  "application/x-mobipocket-ebook",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "text/plain",
  "text/markdown",
  "text/x-markdown",
];

const EXTENSION_MAP: Record<string, string> = {
  "application/pdf": "pdf",
  "application/epub+zip": "epub",
  "application/x-mobipocket-ebook": "mobi",
  "application/msword": "doc",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
  "application/vnd.ms-powerpoint": "ppt",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation": "pptx",
  "text/plain": "txt",
  "text/markdown": "md",
  "text/x-markdown": "md",
};

export async function POST(req: Request) {
  await ensureLocalUser();

  try {
    // Validate content type before parsing
    const contentType = req.headers.get("content-type") || "";
    if (!contentType.includes("multipart/form-data")) {
      return NextResponse.json(
        { error: "Request must be multipart/form-data with a file." },
        { status: 400 }
      );
    }

    const formData = await req.formData();
    const file = formData.get("file") as File;

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    if (!ALLOWED_TYPES.includes(file.type)) {
      return NextResponse.json(
        { error: `File type ${file.type} not supported. Supported: PDF, EPUB, DOCX, PPTX, TXT, MD` },
        { status: 400 }
      );
    }

    const maxSize = parseInt(process.env.MAX_FILE_SIZE_MB || "50", 10) * 1024 * 1024;
    if (file.size > maxSize) {
      return NextResponse.json(
        { error: `File too large. Maximum size: ${process.env.MAX_FILE_SIZE_MB || 50}MB` },
        { status: 400 }
      );
    }

    const uploadDir = path.join(process.cwd(), "public", "uploads");
    await mkdir(uploadDir, { recursive: true });

    const ext = EXTENSION_MAP[file.type] || "bin";
    const fileName = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
    const filePath = path.join(uploadDir, fileName);

    const bytes = await file.arrayBuffer();
    await writeFile(filePath, Buffer.from(bytes));

    const extFromName = file.name.split(".").pop()?.toLowerCase();
    const sourceType = EXTENSION_MAP[file.type] || extFromName || "bin";

    const document = await prisma.document.create({
      data: {
        userId: LOCAL_USER_ID,
        title: file.name.replace(/\.[^.]+$/, ""),
        sourceType: sourceType,
        fileKey: `/uploads/${fileName}`,
        fileName: file.name,
        fileSize: file.size,
        status: "uploaded",
        progress: 0,
      },
    });

    processDocument(document.id).catch((err) => {
      console.error(`Processing failed for document ${document.id}:`, err);
    });

    return NextResponse.json(
      { documentId: document.id, status: "processing" },
      { status: 201 }
    );
  } catch (error) {
    console.error("Upload error:", error);
    return NextResponse.json(
      { error: "Upload failed. Please try again." },
      { status: 500 }
    );
  }
}
