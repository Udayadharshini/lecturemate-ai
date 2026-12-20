
import { createEmbedding } from "./create-embedding";
import { supabaseAdmin } from "./supabase-admin";

export async function retrieveCloudChunks(
  question,
  documentId,
  topK = 3,
  minScore = 0.65
) {
  // Convert the student's question into an embedding
  const questionEmbedding = await createEmbedding(question);

  // Search for similar chunks in Supabase
  const { data, error } = await supabaseAdmin.rpc(
    "match_document_chunks",
    {
      query_embedding: JSON.stringify(questionEmbedding),
      match_count: topK,
      filter_document_id: documentId,
    }
  );

  if (error) {
    console.error("Cloud retrieval error:", error);
    throw new Error("Unable to search uploaded documents.");
  }

  // Keep only sufficiently relevant results
  return (data || [])
    .filter((item) => item.similarity >= minScore)
    .map((item) => ({
      id: item.id,
      documentId: item.document_id,
      text: item.content,
      score: item.similarity,
    }));
}
