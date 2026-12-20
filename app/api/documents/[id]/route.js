
import { NextResponse } from "next/server";
import { supabaseAdmin } from "../../../lib/supabase-admin";

export const runtime = "nodejs";

export async function DELETE(request, { params }) {
  try {
    const { id } = await params;

    // Validate document ID
    const uuidPattern =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

    if (!uuidPattern.test(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid document ID." },
        { status: 400 }
      );
    }

    // Find the document
    const { data: document, error: fetchError } =
      await supabaseAdmin
        .from("documents")
        .select("id, file_name, storage_path")
        .eq("id", id)
        .single();

    if (fetchError || !document) {
      return NextResponse.json(
        { success: false, message: "Document not found." },
        { status: 404 }
      );
    }

    // Remove the PDF from Supabase Storage
    const { error: storageError } =
      await supabaseAdmin.storage
        .from("lecturemate-documents")
        .remove([document.storage_path]);

    if (storageError) {
      throw storageError;
    }

    // Delete document record.
    // Associated chunks are deleted by ON DELETE CASCADE.
    const { error: deleteError } = await supabaseAdmin
      .from("documents")
      .delete()
      .eq("id", id);

    if (deleteError) {
      throw deleteError;
    }

    return NextResponse.json({
      success: true,
      message: "Document deleted successfully!",
      deletedDocument: document.file_name,
    });

  } catch (error) {
    console.error("Document deletion error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to delete the document.",
      },
      { status: 500 }
    );
  }
}
