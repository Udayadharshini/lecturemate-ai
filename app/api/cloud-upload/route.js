
import { NextResponse } from "next/server";
import { supabaseAdmin } from "../../lib/supabase-admin";
import { randomUUID } from "node:crypto";

export const runtime = "nodejs";

const MAX_FILE_SIZE = 10 * 1024 * 1024;

export async function POST(request) {
  let storagePath = null;

  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!file || typeof file.arrayBuffer !== "function") {
      return NextResponse.json(
        { success: false, message: "Please select a PDF." },
        { status: 400 }
      );
    }

    if (
      file.type !== "application/pdf" ||
      !file.name.toLowerCase().endsWith(".pdf")
    ) {
      return NextResponse.json(
        { success: false, message: "Only PDF files are allowed." },
        { status: 400 }
      );
    }

    if (file.size === 0 || file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { success: false, message: "PDF must be between 1 byte and 10 MB." },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());

    if (buffer.subarray(0, 5).toString() !== "%PDF-") {
      return NextResponse.json(
        { success: false, message: "Invalid PDF file." },
        { status: 400 }
      );
    }

    // Clean the filename and prevent duplicate .pdf extensions
    const originalName = file.name
      .replace(/[^a-zA-Z0-9._-]/g, "_")
      .replace(/(\.pdf)+$/i, "");

    const safeName = `${originalName}.pdf`;

    storagePath = `${randomUUID()}-${safeName}`;

    const { error: uploadError } = await supabaseAdmin.storage
      .from("lecturemate-documents")
      .upload(storagePath, buffer, {
        contentType: "application/pdf",
        upsert: false,
      });

    if (uploadError) throw uploadError;

    const { data, error: dbError } = await supabaseAdmin
      .from("documents")
      .insert({
        file_name: safeName,
        storage_path: storagePath,
      })
      .select()
      .single();

    if (dbError) {
      await supabaseAdmin.storage
        .from("lecturemate-documents")
        .remove([storagePath]);

      throw dbError;
    }

    return NextResponse.json({
      success: true,
      message: "PDF uploaded and recorded successfully!",
      document: data,
    });

  } catch (error) {
    console.error("Cloud upload error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Cloud PDF upload failed.",
      },
      { status: 500 }
    );
  }
}
