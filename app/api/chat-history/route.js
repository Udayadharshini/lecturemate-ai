
import { NextResponse } from "next/server";
import { supabaseAdmin } from "../../lib/supabase-admin";

export const runtime = "nodejs";


export async function GET() {
  try {
    const { data, error } = await supabaseAdmin
      .from("chat_sessions")
      .select(`
        id,
        title,
        mode,
        document_id,
        created_at,
        chat_messages (
          id,
          role,
          content,
          sources,
          created_at
        )
      `)
      .order("created_at", { ascending: false });

    if (error) throw error;

    return NextResponse.json({
      success: true,
      conversations: data || [],
    });
  } catch (error) {
    console.error("Chat history loading error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to load chat history.",
      },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const { sessionId, question, answer, mode, documentId, sources } =
      await request.json();

    if (!question?.trim() || !answer?.trim()) {
      return NextResponse.json(
        { success: false, message: "Question and answer are required." },
        { status: 400 }
      );
    }

    let currentSessionId = sessionId;

    // Create a new conversation if one doesn't exist
    if (!currentSessionId) {
      const { data: session, error } = await supabaseAdmin
        .from("chat_sessions")
        .insert({
          title: question.slice(0, 80),
          mode: mode || "rag",
          document_id: documentId || null,
        })
        .select("id")
        .single();

      if (error) throw error;

      currentSessionId = session.id;
    }

    // Save the user's question
    const { error: userError } = await supabaseAdmin
      .from("chat_messages")
      .insert({
        session_id: currentSessionId,
        role: "user",
        content: question,
      });

    if (userError) throw userError;

    // Save the AI response and its sources
    const { error: assistantError } = await supabaseAdmin
      .from("chat_messages")
      .insert({
        session_id: currentSessionId,
        role: "assistant",
        content: answer,
        sources: sources || [],
      });

    if (assistantError) throw assistantError;

    return NextResponse.json({
      success: true,
      sessionId: currentSessionId,
      message: "Conversation saved successfully!",
    });
  } catch (error) {
    console.error("Chat history save error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to save conversation." },
      { status: 500 }
    );
  }
}
