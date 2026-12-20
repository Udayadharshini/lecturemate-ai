import { NextResponse } from "next/server";
import { generateRAGAnswer } from "../../lib/generate-rag-answer";

export async function POST(request) {
  try {
    const { question } = await request.json();

    if (!question || !question.trim()) {
      return NextResponse.json(
        { error: "Please enter your question." },
        { status: 400 }
      );
    }

    if (question.length > 1000) {
      return NextResponse.json(
        { error: "Your question is too long." },
        { status: 400 }
      );
    }

    const result = await generateRAGAnswer(question);

    return NextResponse.json({
      success: true,
      answer: result.answer,
      sources: result.sources,
    });

  } catch (error) {
    console.error("RAG API error:", error);

    return NextResponse.json(
      { error: "Unable to generate a RAG answer." },
      { status: 500 }
    );
  }
}
