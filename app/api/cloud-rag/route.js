
import { NextResponse } from "next/server";
import { generateCloudRAGAnswer } from "../../lib/generate-cloud-rag-answer";

export const runtime = "nodejs";

export async function POST(request) {
  try {
    const { question, documentId } = await request.json();

    if (!question || !documentId) {
      return NextResponse.json(
        {
          success: false,
          message: "Question and document ID are required.",
        },
        { status: 400 }
      );
    }

    const result = await generateCloudRAGAnswer(
      question.trim(),
      documentId
    );

    return NextResponse.json({
      success: true,
      answer: result.answer,
      sources: result.sources,
    });

  } catch (error) {
    console.error("Cloud RAG API error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to generate an answer. Please try again.",
      },
      { status: 500 }
    );
  }
}
