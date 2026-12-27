import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

export async function GET() {
  try {
    const { data, error } = await supabase
      .from("accounts")
      .select("*")
      .order("created_at", { ascending: true });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ accounts: data ?? [] });
  } catch {
    return NextResponse.json(
      { error: "Failed to fetch accounts" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      name?: string;
      account_type?: string;
      balance?: number;
    };

    if (!body.name || !body.name.trim()) {
      return NextResponse.json(
        { error: "Account name is required" },
        { status: 400 }
      );
    }

    if (
      body.account_type !== "bank" &&
      body.account_type !== "cash" &&
      body.account_type !== "wallet"
    ) {
      return NextResponse.json(
        { error: "Account type must be 'bank', 'cash', or 'wallet'" },
        { status: 400 }
      );
    }

    const balance = Number(body.balance ?? 0);
    if (!Number.isFinite(balance)) {
      return NextResponse.json(
        { error: "Balance must be a valid number" },
        { status: 400 }
      );
    }

    const { data, error } = await supabase
      .from("accounts")
      .insert([
        {
          name: body.name.trim(),
          account_type: body.account_type,
          balance,
        },
      ])
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ account: data }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload" },
      { status: 400 }
    );
  }
}
