import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { ChatMessage } from "@/types/transaction";

export async function POST(request: NextRequest) {
  try {
    const apiKey = process.env.OPENROUTER_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "OpenRouter API key is not configured on the server." },
        { status: 500 }
      );
    }

    const body = (await request.json()) as {
      messages?: ChatMessage[];
    };

    if (!body.messages || !Array.isArray(body.messages) || body.messages.length === 0) {
      return NextResponse.json(
        { error: "Messages array is required" },
        { status: 400 }
      );
    }

    // Fetch recent transactions, accounts, and pending loans from Supabase for context-aware advice
    const [{ data: transactions }, { data: accounts }, { data: loans }] =
      await Promise.all([
        supabase
          .from("transactions")
          .select("title, amount, type, category, date")
          .order("date", { ascending: false })
          .limit(50),
        supabase.from("accounts").select("name, account_type, balance"),
        supabase
          .from("loans")
          .select("person_name, loan_type, amount, status, due_date")
          .order("date", { ascending: false })
          .limit(30),
      ]);

    const totalIncome = (transactions ?? [])
      .filter((t) => t.type === "income")
      .reduce((sum, t) => sum + Number(t.amount), 0);
    const totalExpense = (transactions ?? [])
      .filter((t) => t.type === "expense")
      .reduce((sum, t) => sum + Number(t.amount), 0);
    const balance = totalIncome - totalExpense;

    const categoryTotals: Record<string, number> = {};
    for (const t of transactions ?? []) {
      if (t.type === "expense") {
        categoryTotals[t.category] =
          (categoryTotals[t.category] || 0) + Number(t.amount);
      }
    }

    const systemPrompt = `You are FinBuddy, a helpful, concise personal finance and budgeting AI assistant inside a Personal Expense & Budget Tracker app.
All currency values are in Pakistani Rupees (PKR). Always format amounts in PKR as whole numbers without decimals.
Here is the user's current financial snapshot from their database:
- Total Income: PKR ${Math.round(totalIncome).toLocaleString("en-US")}
- Total Expenses: PKR ${Math.round(totalExpense).toLocaleString("en-US")}
- Net Cashflow Balance: PKR ${Math.round(balance).toLocaleString("en-US")}
- Expense Breakdown by Category: ${JSON.stringify(categoryTotals)}
- Accounts & Cash Balances: ${JSON.stringify(accounts ?? [])}
- Lent & Borrowed Money (Loans): ${JSON.stringify(loans ?? [])}
- Recent Transactions (up to 50): ${JSON.stringify(transactions ?? [])}

Use this data to answer questions accurately, spot spending trends, remind about pending loans, and offer practical budgeting tips. Keep responses clear, friendly, and concise.`;

    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "http://localhost:3000",
        "X-Title": "Personal Expense & Budget Tracker",
      },
      body: JSON.stringify({
        model: "openai/gpt-4o-mini",
        messages: [
          { role: "system", content: systemPrompt },
          ...body.messages.slice(-10),
        ],
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      return NextResponse.json(
        { error: `OpenRouter API error: ${response.status} ${errText}` },
        { status: 502 }
      );
    }

    const data = await response.json();
    const reply =
      data?.choices?.[0]?.message?.content ??
      "Sorry, I could not generate a response.";

    return NextResponse.json({ reply });
  } catch {
    return NextResponse.json(
      { error: "Failed to process chat request" },
      { status: 500 }
    );
  }
}
