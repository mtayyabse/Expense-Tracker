import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedClient } from "@/lib/supabaseAuth";
import { ChatMessage } from "@/types/transaction";

const CHAT_TOOLS = [
  {
    type: "function",
    function: {
      name: "add_transaction",
      description:
        "Record a new income or expense transaction in the user's Supabase database.",
      parameters: {
        type: "object",
        properties: {
          type: {
            type: "string",
            enum: ["income", "expense"],
            description: "Whether this is income or an expense.",
          },
          category: {
            type: "string",
            description:
              "For expense: Food & Dining, Transportation, Housing & Rent, Utilities, Entertainment, Shopping, Health, Education, or Other. For income: Salary, Freelance, Investments, Gift, or Other.",
          },
          amount: {
            type: "number",
            description: "Positive amount in PKR (whole number).",
          },
          date: {
            type: "string",
            description: "YYYY-MM-DD date. Defaults to today if omitted.",
          },
          notes: {
            type: "string",
            description: "Optional short note/description.",
          },
        },
        required: ["type", "category", "amount"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "add_account",
      description: "Add a new bank account, cash wallet, or mobile wallet.",
      parameters: {
        type: "object",
        properties: {
          name: {
            type: "string",
            description:
              "Account name, e.g., HBL, Meezan Bank, JazzCash, EasyPaisa, or Cash in Hand.",
          },
          account_type: {
            type: "string",
            enum: ["bank", "cash", "wallet"],
            description: "Type of account.",
          },
          balance: {
            type: "number",
            description: "Current balance in PKR.",
          },
        },
        required: ["name", "account_type", "balance"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "transfer_money",
      description:
        "Transfer money between two existing accounts/cash wallets by matching their names.",
      parameters: {
        type: "object",
        properties: {
          from_account_name: {
            type: "string",
            description: "Name (or partial name) of the source account.",
          },
          to_account_name: {
            type: "string",
            description: "Name (or partial name) of the destination account.",
          },
          amount: {
            type: "number",
            description: "Positive amount in PKR to transfer.",
          },
          date: {
            type: "string",
            description: "YYYY-MM-DD date. Defaults to today if omitted.",
          },
          notes: {
            type: "string",
            description: "Optional note.",
          },
        },
        required: ["from_account_name", "to_account_name", "amount"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "add_loan",
      description: "Record money lent to someone or borrowed from someone.",
      parameters: {
        type: "object",
        properties: {
          person_name: {
            type: "string",
            description: "Name of the person.",
          },
          loan_type: {
            type: "string",
            enum: ["lent", "borrowed"],
            description: "'lent' if the user gave money, 'borrowed' if the user took money.",
          },
          amount: {
            type: "number",
            description: "Positive amount in PKR.",
          },
          date: {
            type: "string",
            description: "YYYY-MM-DD date. Defaults to today if omitted.",
          },
        },
        required: ["person_name", "loan_type", "amount"],
      },
    },
  },
];

function formatPKR(n: number) {
  return `PKR ${Math.round(n).toLocaleString("en-US")}`;
}

export async function POST(request: NextRequest) {
  try {
    const auth = await getAuthenticatedClient(request);
    if (auth.errorResponse) return auth.errorResponse;
    const { supabase, user } = auth;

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

    const today = new Date().toISOString().split("T")[0];

    const [{ data: transactions }, { data: accounts }, { data: loans }] =
      await Promise.all([
        supabase
          .from("transactions")
          .select("title, amount, type, category, date")
          .order("date", { ascending: false })
          .limit(50),
        supabase.from("accounts").select("id, name, account_type, balance"),
        supabase
          .from("loans")
          .select("person_name, loan_type, amount, status, date")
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

    const systemPrompt = `You are FinBuddy, a helpful, concise personal finance AI assistant inside FinTrack AI (a Personal Expense & Budget Tracker app).
Today's date is ${today}.
All currency values are in Pakistani Rupees (PKR). Always format amounts as whole PKR numbers without decimals (e.g., PKR 5,000).

You CAN both answer questions AND directly record data using your tools when the user asks you to add/record/log:
- Income or expenses -> call add_transaction
- Bank accounts, cash, or mobile wallets -> call add_account
- Transfers between accounts/cash -> call transfer_money
- Money lent to or borrowed from someone -> call add_loan

Here is the user's current live financial snapshot:
- Total Income: ${formatPKR(totalIncome)}
- Total Expenses: ${formatPKR(totalExpense)}
- Net Cashflow Balance: ${formatPKR(balance)}
- Expense Breakdown by Category: ${JSON.stringify(categoryTotals)}
- Accounts & Cash Balances: ${JSON.stringify(
      (accounts ?? []).map((a) => ({
        name: a.name,
        type: a.account_type,
        balance: a.balance,
      }))
    )}
- Lent & Borrowed Money (Loans): ${JSON.stringify(loans ?? [])}
- Recent Transactions (up to 50): ${JSON.stringify(transactions ?? [])}

When the user asks to log an entry, call the appropriate tool immediately and confirm concisely what was saved.`;

    const openRouterMessages: Record<string, unknown>[] = [
      { role: "system", content: systemPrompt },
      ...body.messages.slice(-10),
    ];

    const firstRes = await fetch(
      "https://openrouter.ai/api/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          "HTTP-Referer": "http://localhost:3000",
          "X-Title": "FinTrack AI",
        },
        body: JSON.stringify({
          model: "openai/gpt-4o-mini",
          messages: openRouterMessages,
          tools: CHAT_TOOLS,
          tool_choice: "auto",
        }),
      }
    );

    if (!firstRes.ok) {
      const errText = await firstRes.text();
      return NextResponse.json(
        { error: `OpenRouter API error: ${firstRes.status} ${errText}` },
        { status: 502 }
      );
    }

    const firstData = await firstRes.json();
    const assistantMsg = firstData?.choices?.[0]?.message;
    const toolCalls = assistantMsg?.tool_calls;

    if (!toolCalls || toolCalls.length === 0) {
      return NextResponse.json({
        reply:
          assistantMsg?.content ?? "Sorry, I could not generate a response.",
        didMutate: false,
        actionsPerformed: [],
      });
    }

    const actionsPerformed: string[] = [];
    const toolErrors: string[] = [];
    const toolResults: Record<string, unknown>[] = [];

    for (const tc of toolCalls) {
      const fnName = tc.function?.name;
      let args: Record<string, unknown> = {};
      try {
        args = JSON.parse(tc.function?.arguments || "{}");
      } catch {
        toolResults.push({
          role: "tool",
          tool_call_id: tc.id,
          content: JSON.stringify({ error: "Invalid arguments JSON" }),
        });
        continue;
      }

      if (fnName === "add_transaction") {
        const type = args.type === "income" ? "income" : "expense";
        const category = String(args.category || "Other").trim();
        const amount = Number(args.amount);
        const date =
          typeof args.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(args.date)
            ? args.date
            : today;
        const notes = args.notes ? String(args.notes).trim() : null;

        if (!Number.isFinite(amount) || amount <= 0) {
          toolResults.push({
            role: "tool",
            tool_call_id: tc.id,
            content: JSON.stringify({ error: "Amount must be positive" }),
          });
          continue;
        }

        const { error } = await supabase.from("transactions").insert([
          {
            user_id: user.id,
            title: category,
            amount,
            type,
            category,
            date,
            notes,
          },
        ]);

        if (error) {
          toolErrors.push(error.message);
          toolResults.push({
            role: "tool",
            tool_call_id: tc.id,
            content: JSON.stringify({ error: error.message }),
          });
        } else {
          actionsPerformed.push(
            `Recorded ${type}: ${formatPKR(amount)} (${category})`
          );
          toolResults.push({
            role: "tool",
            tool_call_id: tc.id,
            content: JSON.stringify({
              success: true,
              type,
              category,
              amount,
              date,
            }),
          });
        }
      } else if (fnName === "add_account") {
        const name = String(args.name || "").trim();
        const accountType =
          args.account_type === "cash" || args.account_type === "wallet"
            ? args.account_type
            : "bank";
        const accBalance = Number(args.balance ?? 0);

        if (!name || !Number.isFinite(accBalance)) {
          toolResults.push({
            role: "tool",
            tool_call_id: tc.id,
            content: JSON.stringify({ error: "Invalid account details" }),
          });
          continue;
        }

        const { error } = await supabase.from("accounts").insert([
          {
            user_id: user.id,
            name,
            account_type: accountType,
            balance: accBalance,
          },
        ]);

        if (error) {
          toolResults.push({
            role: "tool",
            tool_call_id: tc.id,
            content: JSON.stringify({ error: error.message }),
          });
        } else {
          actionsPerformed.push(
            `Added ${accountType} account: ${name} (${formatPKR(accBalance)})`
          );
          toolResults.push({
            role: "tool",
            tool_call_id: tc.id,
            content: JSON.stringify({
              success: true,
              name,
              account_type: accountType,
              balance: accBalance,
            }),
          });
        }
      } else if (fnName === "transfer_money") {
        const fromQuery = String(args.from_account_name || "").toLowerCase();
        const toQuery = String(args.to_account_name || "").toLowerCase();
        const amount = Number(args.amount);
        const date =
          typeof args.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(args.date)
            ? args.date
            : today;
        const notes = args.notes ? String(args.notes).trim() : null;

        const accList = accounts ?? [];
        const fromAcc = accList.find((a) =>
          a.name.toLowerCase().includes(fromQuery)
        );
        const toAcc = accList.find((a) =>
          a.name.toLowerCase().includes(toQuery)
        );

        if (!fromAcc || !toAcc || fromAcc.id === toAcc.id) {
          toolResults.push({
            role: "tool",
            tool_call_id: tc.id,
            content: JSON.stringify({
              error:
                "Could not find two distinct matching accounts. Ask the user to verify account names.",
            }),
          });
          continue;
        }

        if (!Number.isFinite(amount) || amount <= 0) {
          toolResults.push({
            role: "tool",
            tool_call_id: tc.id,
            content: JSON.stringify({ error: "Amount must be positive" }),
          });
          continue;
        }

        const { error: u1 } = await supabase
          .from("accounts")
          .update({ balance: Number(fromAcc.balance) - amount })
          .eq("id", fromAcc.id);
        const { error: u2 } = await supabase
          .from("accounts")
          .update({ balance: Number(toAcc.balance) + amount })
          .eq("id", toAcc.id);
        const { error: tErr } = await supabase.from("transfers").insert([
          {
            user_id: user.id,
            from_account_id: fromAcc.id,
            to_account_id: toAcc.id,
            amount,
            date,
            notes,
          },
        ]);

        if (u1 || u2 || tErr) {
          toolResults.push({
            role: "tool",
            tool_call_id: tc.id,
            content: JSON.stringify({
              error: u1?.message || u2?.message || tErr?.message,
            }),
          });
        } else {
          actionsPerformed.push(
            `Transferred ${formatPKR(amount)}: ${fromAcc.name} → ${toAcc.name}`
          );
          toolResults.push({
            role: "tool",
            tool_call_id: tc.id,
            content: JSON.stringify({
              success: true,
              from: fromAcc.name,
              to: toAcc.name,
              amount,
            }),
          });
        }
      } else if (fnName === "add_loan") {
        const personName = String(args.person_name || "").trim();
        const loanType = args.loan_type === "borrowed" ? "borrowed" : "lent";
        const amount = Number(args.amount);
        const date =
          typeof args.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(args.date)
            ? args.date
            : today;

        if (!personName || !Number.isFinite(amount) || amount <= 0) {
          toolResults.push({
            role: "tool",
            tool_call_id: tc.id,
            content: JSON.stringify({ error: "Invalid loan details" }),
          });
          continue;
        }

        const { error } = await supabase.from("loans").insert([
          {
            user_id: user.id,
            person_name: personName,
            loan_type: loanType,
            amount,
            date,
            status: "pending",
          },
        ]);

        if (error) {
          toolResults.push({
            role: "tool",
            tool_call_id: tc.id,
            content: JSON.stringify({ error: error.message }),
          });
        } else {
          actionsPerformed.push(
            `Recorded loan (${loanType}): ${formatPKR(amount)} — ${personName}`
          );
          toolResults.push({
            role: "tool",
            tool_call_id: tc.id,
            content: JSON.stringify({
              success: true,
              person_name: personName,
              loan_type: loanType,
              amount,
              date,
            }),
          });
        }
      }
    }

    // Do not ask the model to paraphrase a failed database write. Returning the
    // actual operation error makes schema and permission problems diagnosable.
    if (toolErrors.length > 0 && actionsPerformed.length === 0) {
      return NextResponse.json(
        { error: `Could not save the requested entry: ${toolErrors.join("; ")}` },
        { status: 400 }
      );
    }

    // Ask the model to write a friendly summary of the performed actions
    const secondRes = await fetch(
      "https://openrouter.ai/api/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          "HTTP-Referer": "http://localhost:3000",
          "X-Title": "FinTrack AI",
        },
        body: JSON.stringify({
          model: "openai/gpt-4o-mini",
          messages: [...openRouterMessages, assistantMsg, ...toolResults],
        }),
      }
    );

    const secondData = secondRes.ok ? await secondRes.json() : null;
    const reply =
      secondData?.choices?.[0]?.message?.content ??
      (actionsPerformed.length > 0
        ? `Done! ${actionsPerformed.join(". ")}.`
        : "Sorry, I could not complete that action.");

    return NextResponse.json({
      reply,
      didMutate: actionsPerformed.length > 0,
      actionsPerformed,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to process chat request" },
      { status: 500 }
    );
  }
}
