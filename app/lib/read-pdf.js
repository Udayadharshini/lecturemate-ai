
import fs from "node:fs/promises";
import path from "node:path";
import pdf from "pdf-parse/lib/pdf-parse.js";

export async function readPDF(fileName) {
  const filePath = path.join(
    process.cwd(),
    "uploads",
    fileName
  );

  const fileBuffer = await fs.readFile(filePath);
  const result = await pdf(fileBuffer);

  return result.text;
}
