
import fs from "node:fs/promises";
import path from "node:path";
import { createEmbedding } from "./create-embedding";
import { cosineSimilarity } from "./similarity";

export async function retrieveRelevantChunks(
  question,
  topK = 3,
  minScore = 0.65
) {
  const indexPath = path.join(
    process.cwd(),
    "documents",
    "embeddings.json"
  );

  const indexData = await fs.readFile(indexPath, "utf-8");
  const knowledgeIndex = JSON.parse(indexData);

  const questionEmbedding = await createEmbedding(question);

  const results = knowledgeIndex.map((item) => ({
    id: item.id,
    source: item.source,
    text: item.text,
    score: cosineSimilarity(
      questionEmbedding,
      item.embedding
    ),
  }));

  results.sort((a, b) => b.score - a.score);

  return results
    .filter((item) => item.score >= minScore)
    .slice(0, topK);
}
