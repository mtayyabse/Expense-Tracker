import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedClient } from "@/lib/supabaseAuth";
import { TransactionInput } from "@/types/transaction";

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getAuthenticatedClient(request);
    if (auth.errorResponse) return auth.errorResponse;
    const { supabase } = auth;

    const { id } = await context.params;
    const body = (await request.json()) as Partial<TransactionInput>;

    const updates: Record<string, unknown> = {};
    if (body.title !== undefined) {
      updates.title =
        body.title.trim() || body.category?.trim() || "Transaction";
    }
    if (body.amount !== undefined) {
      const amount = Number(body.amount);
      if (!Number.isFinite(amount) || amount <= 0) {
        return NextResponse.json(
          { error: "Amount must be a positive number" },
          { status: 400 }
        );
      }
      updates.amount = amount;
    }
    if (body.type !== undefined) {
      if (body.type !== "income" && body.type !== "expense") {
        return NextResponse.json(
          { error: "Type must be 'income' or 'expense'" },
          { status: 400 }
        );
      }
      updates.type = body.type;
    }
    if (body.category !== undefined) {
      updates.category = body.category.trim();
    }
    if (body.date !== undefined) {
      updates.date = body.date;
    }
    if (body.notes !== undefined) {
      updates.notes = body.notes?.trim() || null;
    }

    const { data, error } = await supabase
      .from("transactions")
      .update(updates)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ transaction: data });
  } catch {
    return NextResponse.json(
      { error: "Failed to update transaction" },
      { status: 400 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getAuthenticatedClient(request);
    if (auth.errorResponse) return auth.errorResponse;
    const { supabase } = auth;

    const { id } = await context.params;

    const { error } = await supabase.from("transactions").delete().eq("id", id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json(
      { error: "Failed to delete transaction" },
      { status: 500 }
    );
  }
}
