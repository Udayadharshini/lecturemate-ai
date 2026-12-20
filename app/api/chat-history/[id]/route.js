
import { NextResponse } from "next/server";
import { supabaseAdmin } from "../../../lib/supabase-admin";

export const runtime = "nodejs";

export async function DELETE(request, { params }) {
  try {
    const { id } = await params;

    // Validate conversation ID
    const uuidPattern =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

    if (!uuidPattern.test(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid conversation ID." },
        { status: 400 }
      );
    }

    // Check whether conversation exists
    const { data: conversation, error: fetchError } =
      await supabaseAdmin
        .from("chat_sessions")
        .select("id")
        .eq("id", id)
        .single();

    if (fetchError || !conversation) {
      return NextResponse.json(
        { success: false, message: "Conversation not found." },
        { status: 404 }
      );
    }

    // Delete conversation
    const { error: deleteError } = await supabaseAdmin
      .from("chat_sessions")
      .delete()
      .eq("id", id);

    if (deleteError) throw deleteError;

    return NextResponse.json({
      success: true,
      message: "Conversation deleted successfully!",
    });
  } catch (error) {
    console.error("Conversation deletion error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to delete conversation." },
      { status: 500 }
    );
  }
}
