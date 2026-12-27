"use client";

import { Transaction } from "@/types/transaction";

interface MonthlyChartProps {
  transactions: Transaction[];
  selectedMonth: string;
  onSelectMonth: (month: string) => void;
}

function formatMonthLabel(ym: string) {
  const [year, month] = ym.split("-");
  const date = new Date(Number(year), Number(month) - 1, 1);
  return date.toLocaleString("en-US", { month: "short", year: "numeric" });
}

function formatPKR(amount: number) {
  return `PKR ${amount.toLocaleString("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })}`;
}

export default function MonthlyChart({
  transactions,
  selectedMonth,
  onSelectMonth,
}: MonthlyChartProps) {
  const byMonth = transactions.reduce<
    Record<string, { income: number; expense: number }>
  >((acc, t) => {
    const ym = t.date ? t.date.slice(0, 7) : "Unknown";
    if (!acc[ym]) acc[ym] = { income: 0, expense: 0 };
    if (t.type === "income") acc[ym].income += Number(t.amount);
    else acc[ym].expense += Number(t.amount);
    return acc;
  }, {});

  const months = Object.entries(byMonth)
    .filter(([ym]) => /^\d{4}-\d{2}$/.test(ym))
    .sort((a, b) => b[0].localeCompare(a[0]));

  if (months.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <h3 className="text-base font-semibold text-slate-900">
          Monthly Income vs Expenses
        </h3>
        <p className="mt-4 text-sm text-slate-500">
          No transactions yet. Add income or expenses to see monthly trends.
        </p>
      </div>
    );
  }

  const maxValue = Math.max(
    ...months.flatMap(([, v]) => [v.income, v.expense]),
    1
  );

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-base font-semibold text-slate-900">
          Monthly Income vs Expenses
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

      <div className="space-y-4">
        {months.map(([ym, { income, expense }]) => {
          const net = income - expense;
          const isSelected = selectedMonth === ym;
          const incomePct = (income / maxValue) * 100;
          const expensePct = (expense / maxValue) * 100;

          return (
            <button
              key={ym}
              type="button"
              onClick={() => onSelectMonth(ym)}
              className={`w-full rounded-xl border p-3 text-left transition ${
                isSelected
                  ? "border-indigo-300 bg-indigo-50/50"
                  : "border-transparent hover:bg-slate-50"
              }`}
            >
              <div className="mb-2 flex items-center justify-between text-sm">
                <span className="font-medium text-slate-900">
                  {formatMonthLabel(ym)}
                </span>
                <span
                  className={`text-xs font-semibold ${
                    net >= 0 ? "text-emerald-600" : "text-rose-600"
                  }`}
                >
                  Net: {net >= 0 ? "+" : "-"}
                  {formatPKR(Math.abs(net))}
                </span>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-emerald-500 transition-all"
                      style={{ width: `${incomePct}%` }}
                    />
                  </div>
                  <span className="w-24 text-right text-xs text-slate-600">
                    {formatPKR(income)}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-rose-500 transition-all"
                      style={{ width: `${expensePct}%` }}
                    />
                  </div>
                  <span className="w-24 text-right text-xs text-slate-600">
                    {formatPKR(expense)}
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </div>
      <p className="mt-3 text-xs text-slate-400">
        Click any month to filter the dashboard and transactions.
      </p>
    </div>
  );
}
