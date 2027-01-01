import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedClient } from "@/lib/supabaseAuth";

export async function GET(request: NextRequest) {
  try {
    const auth = await getAuthenticatedClient(request);
    if (auth.errorResponse) return auth.errorResponse;
    const { supabase } = auth;

    const { data, error } = await supabase
      .from("transfers")
      .select("*")
      .order("date", { ascending: false })
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ transfers: data ?? [] });
  } catch {
    return NextResponse.json(
      { error: "Failed to fetch transfers" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await getAuthenticatedClient(request);
    if (auth.errorResponse) return auth.errorResponse;
    const { supabase, user } = auth;

    const body = (await request.json()) as {
      from_account_id?: string;
      to_account_id?: string;
      amount?: number;
      date?: string;
      notes?: string;
    };

    if (!body.from_account_id || !body.to_account_id) {
      return NextResponse.json(
        { error: "Source and destination accounts are required" },
        { status: 400 }
      );
    }

    if (body.from_account_id === body.to_account_id) {
      return NextResponse.json(
        { error: "Source and destination accounts must be different" },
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

    // Fetch current balances
    const { data: accounts, error: accErr } = await supabase
      .from("accounts")
      .select("*")
      .in("id", [body.from_account_id, body.to_account_id]);

    if (accErr || !accounts || accounts.length !== 2) {
      return NextResponse.json(
        { error: "Could not find both accounts" },
        { status: 404 }
      );
    }

    const fromAcc = accounts.find((a) => a.id === body.from_account_id)!;
    const toAcc = accounts.find((a) => a.id === body.to_account_id)!;

    const newFromBalance = Number(fromAcc.balance) - amount;
    const newToBalance = Number(toAcc.balance) + amount;

    const { error: upd1 } = await supabase
      .from("accounts")
      .update({ balance: newFromBalance })
      .eq("id", fromAcc.id);
    if (upd1) {
      return NextResponse.json({ error: upd1.message }, { status: 500 });
    }

    const { error: upd2 } = await supabase
      .from("accounts")
      .update({ balance: newToBalance })
      .eq("id", toAcc.id);
    if (upd2) {
      // Rollback source balance best-effort
      await supabase
        .from("accounts")
        .update({ balance: Number(fromAcc.balance) })
        .eq("id", fromAcc.id);
      return NextResponse.json({ error: upd2.message }, { status: 500 });
    }

    const { data: transfer, error: trErr } = await supabase
      .from("transfers")
      .insert([
        {
          user_id: user.id,
          from_account_id: body.from_account_id,
          to_account_id: body.to_account_id,
          amount,
          date: body.date || new Date().toISOString().split("T")[0],
          notes: body.notes?.trim() || null,
        },
      ])
      .select()
      .single();

    if (trErr) {
      return NextResponse.json({ error: trErr.message }, { status: 500 });
    }

    return NextResponse.json({ transfer }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload" },
      { status: 400 }
    );
  }
}
