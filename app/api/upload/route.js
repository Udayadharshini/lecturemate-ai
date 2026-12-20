
import { NextResponse } from "next/server";
import fs from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";

export const runtime = "nodejs";

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const MAX_FILES = 5;

export async function POST(request) {
  try {
    const formData = await request.formData();
    const files = formData.getAll("files");

    if (files.length === 0) {
      return NextResponse.json(
        { success: false, error: "Please select PDF files." },
        { status: 400 }
      );
    }

    if (files.length > MAX_FILES) {
      return NextResponse.json(
        { success: false, error: "Maximum 5 PDFs allowed." },
        { status: 400 }
      );
    }

    const uploadDir = path.join(process.cwd(), "uploads");
    await fs.mkdir(uploadDir, { recursive: true });

    const uploadedFiles = [];

    for (const file of files) {
      if (
        typeof file.arrayBuffer !== "function" ||
        file.type !== "application/pdf" ||
        !file.name.toLowerCase().endsWith(".pdf")
      ) {
        return NextResponse.json(
          { success: false, error: "Only PDF files are allowed." },
          { status: 400 }
        );
      }

      if (file.size === 0 || file.size > MAX_FILE_SIZE) {
        return NextResponse.json(
          { success: false, error: "Each PDF must be between 1 byte and 10 MB." },
          { status: 400 }
        );
      }

      const buffer = Buffer.from(await file.arrayBuffer());

      // Check the PDF file signature
      if (buffer.subarray(0, 5).toString() !== "%PDF-") {
        return NextResponse.json(
          { success: false, error: "Invalid PDF file." },
          { status: 400 }
        );
      }

      const originalName = path.basename(file.name)
        .replace(/[^a-zA-Z0-9._-]/g, "_");

      const uniqueName = `${path.parse(originalName).name}-${randomUUID()}.pdf`;

      await fs.writeFile(
        path.join(uploadDir, uniqueName),
        buffer,
        { flag: "wx" }
      );

      uploadedFiles.push(uniqueName);
    }

    return NextResponse.json({
      success: true,
      message: "PDF files uploaded successfully.",
      files: uploadedFiles,
    });
  } catch (error) {
    console.error("Upload error:", error);

    return NextResponse.json(
      { success: false, error: "PDF upload failed." },
      { status: 500 }
    );
  }
}
