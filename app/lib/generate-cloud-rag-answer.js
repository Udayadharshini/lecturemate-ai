
import { GoogleGenAI } from "@google/genai";
import { retrieveCloudChunks } from "./retrieve-cloud";
import { supabaseAdmin } from "./supabase-admin";

export async function generateCloudRAGAnswer(question, documentId) {
  const results = await retrieveCloudChunks(question, documentId);

  if (results.length === 0) {
    return {
      answer:
        "I couldn't find this information in the uploaded document.",
      sources: [],
    };
  }

  // Get the original PDF filename
  const { data: document, error } = await supabaseAdmin
    .from("documents")
    .select("file_name")
    .eq("id", documentId)
    .single();

  if (error) {
    throw new Error("Unable to retrieve document details.");
  }

  const context = results
    .map(
      (item, index) =>
        `Source ${index + 1}:\n${item.text}`
    )
    .join("\n\n");

  const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
  });

  const response = await ai.models.generateContent({
    model: "gemini-3.5-flash-lite",
    contents: `
You are LectureMate AI, a helpful study assistant.

Answer the student's question using ONLY the document content below.

Instructions:
- Use simple, student-friendly English.
- Explain concepts clearly.
- Use headings and bullet points when useful.
- Never invent information.
- If the answer is unavailable, say:
  "I couldn't find this information in the uploaded document."

DOCUMENT CONTENT:
${context}

STUDENT QUESTION:
${question}
`,
  });

  return {
    answer: response.text,
    sources: results.map((item, index) => ({
      passage: index + 1,
      fileName: document.file_name,
      text: item.text,
      similarity: Number(item.score.toFixed(3)),
    })),
  };
}
