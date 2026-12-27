"use client";

import { useState } from "react";
import { TrendingUp, TrendingDown, BarChart3, Award } from "lucide-react";
import { Transaction } from "@/types/transaction";

interface ReportsPanelProps {
  transactions: Transaction[];
  onSelectMonth: (ym: string) => void;
}

function getLastNMonths(n: number): string[] {
  const result: string[] = [];
  const now = new Date();
  for (let i = 0; i < n; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    result.push(ym);
  }
  return result;
}

function formatMonthLabel(ym: string) {
  const [year, month] = ym.split("-");
  const date = new Date(Number(year), Number(month) - 1, 1);
  return date.toLocaleString("en-US", { month: "short", year: "numeric" });
}

function formatPKR(amount: number) {
  return `PKR ${Math.round(amount).toLocaleString("en-US")}`;
}

const BAR_COLORS = [
  "bg-indigo-500",
  "bg-rose-500",
  "bg-amber-500",
  "bg-emerald-500",
  "bg-cyan-500",
  "bg-violet-500",
];

export default function ReportsPanel({
  transactions,
  onSelectMonth,
}: ReportsPanelProps) {
  const [range, setRange] = useState<3 | 6 | 12>(6);

  const months = getLastNMonths(range);
  const monthSet = new Set(months);

  const rangeTransactions = transactions.filter(
    (t) => t.date && monthSet.has(t.date.slice(0, 7))
  );

  const totalIncome = rangeTransactions
    .filter((t) => t.type === "income")
    .reduce((sum, t) => sum + Number(t.amount), 0);

  const totalExpense = rangeTransactions
    .filter((t) => t.type === "expense")
    .reduce((sum, t) => sum + Number(t.amount), 0);

  const netTotal = totalIncome - totalExpense;
  const avgMonthlyExpense = totalExpense / range;

  const monthlyData = months.map((ym) => {
    const monthTx = rangeTransactions.filter((t) => t.date?.startsWith(ym));
    const income = monthTx
      .filter((t) => t.type === "income")
      .reduce((sum, t) => sum + Number(t.amount), 0);
    const expense = monthTx
      .filter((t) => t.type === "expense")
      .reduce((sum, t) => sum + Number(t.amount), 0);
    return { ym, income, expense, net: income - expense };
  });

  const bestMonth = monthlyData.reduce<{ ym: string; net: number } | null>(
    (best, curr) => {
      if (curr.income === 0 && curr.expense === 0) return best;
      if (!best || curr.net > best.net) return { ym: curr.ym, net: curr.net };
      return best;
    },
    null
  );

  const maxBar = Math.max(
    ...monthlyData.flatMap((m) => [m.income, m.expense]),
    1
  );

  const categoryTotals = rangeTransactions
    .filter((t) => t.type === "expense")
    .reduce<Record<string, number>>((acc, t) => {
      acc[t.category] = (acc[t.category] || 0) + Number(t.amount);
      return acc;
    }, {});

  const topCategories = Object.entries(categoryTotals).sort(
    (a, b) => b[1] - a[1]
  );

  return (
    <div className="space-y-6">
      {/* Header & Range Selector */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <BarChart3 className="h-5 w-5 text-indigo-600" />
            Financial Reports
          </h2>
          <p className="text-xs text-slate-500">
            Multi-month overview of your income, expenses, and savings
          </p>
        </div>

        <div className="inline-flex rounded-xl bg-slate-100 p-1">
          {([3, 6, 12] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRange(r)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                range === r
                  ? "bg-white text-indigo-600 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {r} Months
            </button>
          ))}
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">
              {range}-Month Income
            </span>
            <TrendingUp className="h-5 w-5 text-emerald-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-emerald-600">
            +{formatPKR(totalIncome)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">
              {range}-Month Expenses
            </span>
            <TrendingDown className="h-5 w-5 text-rose-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-rose-600">
            -{formatPKR(totalExpense)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">
              Net ({range} Months)
            </span>
            <span
              className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                netTotal >= 0
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-rose-50 text-rose-700"
              }`}
            >
              {netTotal >= 0 ? "Saved" : "Overspent"}
            </span>
          </div>
          <p
            className={`mt-2 text-2xl font-bold ${
              netTotal >= 0 ? "text-emerald-600" : "text-rose-600"
            }`}
          >
            {netTotal >= 0 ? "+" : "-"}
            {formatPKR(Math.abs(netTotal))}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">
              Avg Monthly Expense
            </span>
            <Award className="h-5 w-5 text-indigo-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {formatPKR(avgMonthlyExpense)}
          </p>
          {bestMonth && (
            <p className="mt-1 text-xs text-slate-500">
              Best month: {formatMonthLabel(bestMonth.ym)} (
              {bestMonth.net >= 0 ? "+" : "-"}
              {formatPKR(Math.abs(bestMonth.net))})
            </p>
          )}
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Month-by-Month Breakdown */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-semibold text-slate-900">
              Month-by-Month Breakdown
            </h3>
            <div className="flex items-center gap-3 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                Income
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
                Expenses
              </span>
            </div>
          </div>

          <div className="space-y-3">
            {monthlyData.map(({ ym, income, expense, net }) => (
              <button
                key={ym}
                type="button"
                onClick={() => onSelectMonth(ym)}
                className="w-full rounded-xl p-2.5 text-left transition hover:bg-slate-50"
              >
                <div className="mb-1.5 flex items-center justify-between text-sm">
                  <span className="font-medium text-slate-900">
                    {formatMonthLabel(ym)}
                  </span>
                  <span
                    className={`text-xs font-semibold ${
                      net >= 0 ? "text-emerald-600" : "text-rose-600"
                    }`}
                  >
                    {net >= 0 ? "+" : "-"}
                    {formatPKR(Math.abs(net))}
                  </span>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-emerald-500"
                        style={{ width: `${(income / maxBar) * 100}%` }}
                      />
                    </div>
                    <span className="w-24 text-right text-xs text-slate-600">
                      {formatPKR(income)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-rose-500"
                        style={{ width: `${(expense / maxBar) * 100}%` }}
                      />
                    </div>
                    <span className="w-24 text-right text-xs text-slate-600">
                      {formatPKR(expense)}
                    </span>
                  </div>
                </div>
              </button>
            ))}
          </div>
          <p className="mt-3 text-xs text-slate-400">
            Click any month to view it on the Dashboard.
          </p>
        </div>

        {/* Top Categories Over Selected Range */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-base font-semibold text-slate-900">
              Top Categories ({range} Months)
            </h3>
            <span className="text-xs font-medium text-slate-500">
              Total: {formatPKR(totalExpense)}
            </span>
          </div>

          {topCategories.length === 0 ? (
            <p className="text-sm text-slate-500">
              No expenses recorded in the last {range} months.
            </p>
          ) : (
            <div className="space-y-3">
              {topCategories.map(([category, amount], idx) => {
                const pct = totalExpense > 0 ? (amount / totalExpense) * 100 : 0;
                const color = BAR_COLORS[idx % BAR_COLORS.length];
                return (
                  <div key={category}>
                    <div className="mb-1 flex items-center justify-between text-sm">
                      <span className="font-medium text-slate-700">
                        {category}
                      </span>
                      <span className="text-slate-600">
                        {formatPKR(amount)}{" "}
                        <span className="text-xs text-slate-400">
                          ({pct.toFixed(0)}%)
                        </span>
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full ${color}`}
                        style={{ width: `${Math.min(pct, 100)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
