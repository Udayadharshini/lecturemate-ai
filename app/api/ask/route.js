
import { GoogleGenAI } from "@google/genai";
import { NextResponse } from "next/server";

export async function POST(request) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        { error: "Gemini API key is missing." },
        { status: 500 }
      );
    }

    const { notes, question } = await request.json();

    // Validate inputs
    if (!notes || !notes.trim()) {
      return NextResponse.json(
        { error: "Please provide your study notes." },
        { status: 400 }
      );
    }

    if (!question || !question.trim()) {
      return NextResponse.json(
        { error: "Please provide your question." },
        { status: 400 }
      );
    }

    if (notes.length > 10000 || question.length > 1000) {
      return NextResponse.json(
        { error: "Your input is too long. Please shorten it." },
        { status: 400 }
      );
    }

    const ai = new GoogleGenAI({ apiKey });

    const requestStart = Date.now();

    const geminiStream = await ai.models.generateContentStream({
      model: "gemini-3.5-flash-lite",

      config: {
        thinkingConfig: {
          thinkingLevel: "MINIMAL",
        },
      },

      contents: `
You are LectureMate AI, a helpful study assistant.

Answer using the student's notes.
Use simple, student-friendly language.
Use headings and bullet points where useful.
Keep the answer clear and concise.
If the answer is not in the notes, mention that.

STUDY NOTES:
${notes}

STUDENT QUESTION:
${question}
`,
    });

    console.log(
  "Gemini stream initialization:",
  (Date.now() - requestStart) / 1000,
  "seconds"
);

    const encoder = new TextEncoder();

    const readableStream = new ReadableStream({
      async start(controller) {
        try {
          let firstChunk = true;
const startTime = Date.now();

for await (const chunk of geminiStream) {
  if (chunk.text) {
    if (firstChunk) {
      console.log(
        "First Gemini chunk received:",
        (Date.now() - startTime) / 1000,
        "seconds"
      );
      firstChunk = false;
    }

    console.log("Received a new chunk");

    controller.enqueue(
      encoder.encode(chunk.text)
    );
  }
}

          controller.close();
        } catch (error) {
          console.error("Streaming Error:", error);
          controller.error(error);
        }
      },
    });

    return new Response(readableStream, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-cache",
      },
    });

  } catch (error) {
    console.error("Gemini API Error:", error);

    if (error.status === 503) {
      return NextResponse.json(
        {
          error: "Gemini is currently busy. Please try again shortly.",
        },
        { status: 503 }
      );
    }

    return NextResponse.json(
      {
        error: "Unable to generate an answer. Please try again.",
      },
      { status: 500 }
    );
  }
}
