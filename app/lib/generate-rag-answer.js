
import { GoogleGenAI } from "@google/genai";
import { retrieveRelevantChunks } from "./retrieve";

export async function generateRAGAnswer(question) {
  // Retrieve relevant document content
  const results = await retrieveRelevantChunks(question);

  // If no relevant information is found, stop here
  if (results.length === 0) {
    return {
      answer:
        "I couldn't find this information in the uploaded document.",
      sources: [],
    };
  }

  const apiKey = process.env.GEMINI_API_KEY;
  const ai = new GoogleGenAI({ apiKey });

  // Prepare retrieved context
  const context = results
    .map(
      (item) =>
        `Source: ${item.source}\nContent: ${item.text}`
    )
    .join("\n\n");

  // Generate an answer using retrieved context
  const response = await ai.models.generateContent({
    model: "gemini-3.5-flash-lite",
    contents: `
You are LectureMate AI, a helpful study assistant.

Answer the student's question using ONLY the provided document context.

Instructions:
- Use simple, student-friendly language.
- Explain clearly with headings and bullet points where useful.
- Do not invent information.
- If the answer is not available in the context, say:
  "I couldn't find this information in the uploaded document."
- Do not write a source citation in your answer. Sources will be displayed separately.

DOCUMENT CONTEXT:
${context}

STUDENT QUESTION:
${question}
`,
  });

  return {
    answer: response.text,
    sources: [
  ...new Set(
    results.map((item) =>
      item.source
        .replace(
          /-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}(?=\.pdf$)/i,
          ""
        )
        .replace(/\.pdf\.pdf$/i, ".pdf")
    )
  ),
], };
}
