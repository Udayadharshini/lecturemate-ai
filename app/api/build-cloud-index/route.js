
import { NextResponse } from "next/server";
import { supabaseAdmin } from "../../lib/supabase-admin";
import { readCloudPDF } from "../../lib/read-cloud-pdf";
import { chunkText } from "../../lib/chunk-text";
import { createEmbedding } from "../../lib/create-embedding";

export const runtime = "nodejs";

export async function POST(request) {
  try {
    const { documentId } = await request.json();

    if (!documentId) {
      return NextResponse.json(
        { success: false, message: "Document ID is required." },
        { status: 400 }
      );
    }

    const { data: document, error: documentError } =
      await supabaseAdmin
        .from("documents")
        .select("*")
        .eq("id", documentId)
        .single();

    if (documentError) throw documentError;

    // Read the PDF from Supabase Storage
    const text = await readCloudPDF(document.storage_path);

    // Split extracted text into chunks
    const chunks = chunkText(text);

    if (chunks.length === 0) {
      throw new Error("No readable text found in the PDF.");
    }

    // Generate embeddings and prepare database records
    const records = [];

    for (let i = 0; i < chunks.length; i++) {
      const embedding = await createEmbedding(chunks[i]);

      records.push({
        document_id: document.id,
        chunk_index: i,
        content: chunks[i],
        embedding,
      });
    }

    // Save the generated chunks and embeddings
    const { error: insertError } = await supabaseAdmin
      .from("document_chunks")
      .insert(records);

    if (insertError) throw insertError;

    return NextResponse.json({
      success: true,
      message: "Cloud document indexed successfully!",
      fileName: document.file_name,
      totalChunks: records.length,
    });

  } catch (error) {
    console.error("Cloud indexing error:", error);

    return NextResponse.json(
      {
        success: false,
        message: error.message || "Cloud indexing failed.",
      },
      { status: 500 }
    );
  }
}