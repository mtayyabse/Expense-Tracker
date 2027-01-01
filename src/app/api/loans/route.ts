import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedClient } from "@/lib/supabaseAuth";

export async function GET(request: NextRequest) {
  try {
    const auth = await getAuthenticatedClient(request);
    if (auth.errorResponse) return auth.errorResponse;
    const { supabase } = auth;

    const { data, error } = await supabase
      .from("loans")
      .select("*")
      .order("status", { ascending: true })
      .order("date", { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ loans: data ?? [] });
  } catch {
    return NextResponse.json(
      { error: "Failed to fetch loans" },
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
      person_name?: string;
      loan_type?: string;
      amount?: number;
      date?: string;
      due_date?: string;
      notes?: string;
    };

    if (!body.person_name || !body.person_name.trim()) {
      return NextResponse.json(
        { error: "Person name is required" },
        { status: 400 }
      );
    }

    if (body.loan_type !== "lent" && body.loan_type !== "borrowed") {
      return NextResponse.json(
        { error: "Loan type must be 'lent' or 'borrowed'" },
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

    const { data, error } = await supabase
      .from("loans")
      .insert([
        {
          user_id: user.id,
          person_name: body.person_name.trim(),
          loan_type: body.loan_type,
          amount,
          date: body.date || new Date().toISOString().split("T")[0],
          due_date: body.due_date || null,
          status: "pending",
          notes: body.notes?.trim() || null,
        },
      ])
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ loan: data }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload" },
      { status: 400 }
    );
  }
}
