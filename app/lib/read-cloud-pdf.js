
import pdf from "pdf-parse/lib/pdf-parse.js";
import { supabaseAdmin } from "./supabase-admin";

export async function readCloudPDF(storagePath) {
  const { data, error } = await supabaseAdmin.storage
    .from("lecturemate-documents")
    .download(storagePath);

  if (error) {
    throw new Error("Unable to download PDF from Supabase.");
  }

  const buffer = Buffer.from(await data.arrayBuffer());

  const result = await pdf(buffer);

  return result.text;
}
