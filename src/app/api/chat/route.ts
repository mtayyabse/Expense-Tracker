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

    // Fetch recent transactions from Supabase to provide context-aware financial advice
    const { data: transactions } = await supabase
      .from("transactions")
      .select("title, amount, type, category, date")
      .order("date", { ascending: false })
      .limit(50);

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
All currency values are in Pakistani Rupees (PKR). Always format amounts in PKR.
Here is the user's current financial snapshot from their database:
- Total Income: PKR ${totalIncome.toFixed(2)}
- Total Expenses: PKR ${totalExpense.toFixed(2)}
- Net Balance: PKR ${balance.toFixed(2)}
- Expense Breakdown by Category: ${JSON.stringify(categoryTotals)}
- Recent Transactions (up to 50): ${JSON.stringify(transactions ?? [])}

Use this data to answer questions accurately, spot spending trends, and offer practical budgeting tips. Keep responses clear, friendly, and concise.`;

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
