
import { NextResponse } from "next/server";
import fs from "node:fs/promises";
import path from "node:path";
import { readPDF } from "../../lib/read-pdf";
import { chunkText } from "../../lib/chunk-text";
import { createEmbedding } from "../../lib/create-embedding";

export const runtime = "nodejs";

export async function GET() {
  try {
    const uploadDir = path.join(process.cwd(), "uploads");

    const files = await fs.readdir(uploadDir);
    const pdfFiles = files.filter((file) =>
      file.toLowerCase().endsWith(".pdf")
    );

    if (pdfFiles.length === 0) {
      return NextResponse.json({
        success: false,
        message: "No PDF files found in uploads folder.",
      });
    }

    const index = [];
    let id = 1;

    for (const fileName of pdfFiles) {
      const text = await readPDF(fileName);
      const chunks = chunkText(text);

      for (const chunk of chunks) {
        const embedding = await createEmbedding(chunk);

        index.push({
          id: id++,
          source: fileName,
          text: chunk,
          embedding,
        });
      }
    }

    const documentsDir = path.join(process.cwd(), "documents");
    await fs.mkdir(documentsDir, { recursive: true });

    await fs.writeFile(
      path.join(documentsDir, "embeddings.json"),
      JSON.stringify(index, null, 2)
    );

    return NextResponse.json({
      success: true,
      message: "Multiple PDF vector index created successfully.",
      totalPDFs: pdfFiles.length,
      totalChunks: index.length,
    });
  } catch (error) {
    console.error("Index building error:", error);

    return NextResponse.json(
      { success: false, error: "Unable to build vector index." },
      { status: 500 }
    );
  }
}
