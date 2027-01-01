import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedClient } from "@/lib/supabaseAuth";
import { TransactionInput } from "@/types/transaction";

export async function GET(request: NextRequest) {
  try {
    const auth = await getAuthenticatedClient(request);
    if (auth.errorResponse) return auth.errorResponse;
    const { supabase } = auth;

    const { searchParams } = new URL(request.url);
    const type = searchParams.get("type");
    const category = searchParams.get("category");

    let query = supabase
      .from("transactions")
      .select("*")
      .order("date", { ascending: false })
      .order("created_at", { ascending: false });

    if (type === "income" || type === "expense") {
      query = query.eq("type", type);
    }
    if (category && category !== "all") {
      query = query.eq("category", category);
    }

    const { data, error } = await query;

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ transactions: data ?? [] });
  } catch {
    return NextResponse.json(
      { error: "Failed to fetch transactions" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await getAuthenticatedClient(request);
    if (auth.errorResponse) return auth.errorResponse;
    const { supabase, user } = auth;

    const body = (await request.json()) as Partial<TransactionInput>;

    if (body.type !== "income" && body.type !== "expense") {
      return NextResponse.json(
        { error: "Type must be 'income' or 'expense'" },
        { status: 400 }
      );
    }

    if (!body.category || typeof body.category !== "string" || !body.category.trim()) {
      return NextResponse.json(
        { error: "Category is required" },
        { status: 400 }
      );
    }

    const amount = Number(body.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      return NextResponse.json(
        { error: "Amount must be a positive number" },
        { status: 400 }
      );
    }

    const date = body.date || new Date().toISOString().split("T")[0];
    const resolvedTitle = body.title?.trim() || body.category.trim();

    const { data, error } = await supabase
      .from("transactions")
      .insert([
        {
          user_id: user.id,
          title: resolvedTitle,
          amount,
          type: body.type,
          category: body.category.trim(),
          date,
          notes: body.notes?.trim() || null,
        },
      ])
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ transaction: data }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload" },
      { status: 400 }
    );
  }
}
