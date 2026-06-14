import { readFile } from "fs/promises";

/**
 * Parse uploaded files into normalized text.
 * Supports txt, md (native) and pdf (via pdf-parse).
 * For docx/pptx/epub, returns a clear message to use the Python worker.
 */
export async function parseFile(filePath: string, fileType: string): Promise<string> {
  const type = fileType.toLowerCase();

  switch (type) {
    case "txt":
      return await readFile(filePath, "utf-8");
    case "md":
    case "markdown":
      return await readFile(filePath, "utf-8");
    case "pdf":
      return await parsePdf(filePath);
    case "docx":
    case "doc":
    case "pptx":
    case "ppt":
    case "epub":
    case "mobi":
      // For binary formats, try basic extraction or return a note
      return await tryExtractText(filePath, type);
    default:
      throw new Error(`Unsupported file type: ${type}`);
  }
}

async function parsePdf(filePath: string): Promise<string> {
  try {
    const pdfModule = await import("pdf-parse") as any;
    const pdfParse = pdfModule.PDFParse || pdfModule.default || pdfModule;
    const buffer = await readFile(filePath);
    const data = await pdfParse(buffer);
    return data.text || "";
  } catch (error: any) {
    console.error("PDF parse error:", error.message);
    throw new Error(
      `Failed to parse PDF. For complex PDFs, use the Python worker. Error: ${error.message}`
    );
  }
}

async function tryExtractText(filePath: string, type: string): Promise<string> {
  // For unsupported binary formats, read raw and try to find text
  try {
    const buffer = await readFile(filePath, "utf-8");
    if (buffer && buffer.length > 100) return buffer;
  } catch {}
  
  throw new Error(
    `${type.toUpperCase()} files require the Python worker for full parsing. ` +
    `Start the worker with: npm run worker:dev`
  );
}

/**
 * Chunk text by structure (headings, paragraphs) rather than raw token count.
 */
export function chunkByStructure(text: string, maxChunkSize = 8000): string[] {
  const lines = text.split("\n");
  const chunks: string[] = [];
  let current = "";

  for (const line of lines) {
    // Start new chunk at headings or if chunk would exceed size
    const isHeading = /^#{1,6}\s/.test(line.trim()) || /^[A-Z][A-Z\s]{10,}$/.test(line.trim());
    
    if ((isHeading && current.length > 500) || current.length + line.length > maxChunkSize) {
      if (current.trim()) chunks.push(current.trim());
      current = "";
    }
    current += line + "\n";
  }
  
  if (current.trim()) chunks.push(current.trim());
  
  return chunks.length > 0 ? chunks : [text.slice(0, maxChunkSize)];
}
