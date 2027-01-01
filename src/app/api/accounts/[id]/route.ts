import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedClient } from "@/lib/supabaseAuth";

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getAuthenticatedClient(request);
    if (auth.errorResponse) return auth.errorResponse;
    const { supabase } = auth;

    const { id } = await context.params;
    const { error } = await supabase.from("accounts").delete().eq("id", id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json(
      { error: "Failed to delete account" },
      { status: 500 }
    );
  }
}
