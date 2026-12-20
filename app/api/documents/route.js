
import { NextResponse } from "next/server";
import { supabaseAdmin } from "../../lib/supabase-admin";

export const runtime = "nodejs";

export async function GET() {
  try {
    const { data, error } = await supabaseAdmin
      .from("documents")
      .select("id, file_name, created_at")
      .order("created_at", { ascending: false });

    if (error) {
      throw error;
    }

    return NextResponse.json({
      success: true,
      documents: data || [],
    });

  } catch (error) {
    console.error("Document library error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to load uploaded documents.",
      },
      { status: 500 }
    );
  }
}
