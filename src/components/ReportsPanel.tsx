"use client";

import { useState } from "react";
import {
  TrendingUp,
  TrendingDown,
  BarChart3,
  Award,
  PiggyBank,
} from "lucide-react";
import { Transaction } from "@/types/transaction";
import CategoryChart from "@/components/CategoryChart";

interface ReportsPanelProps {
  transactions: Transaction[];
  onSelectMonth: (ym: string) => void;
}

function getLastNMonths(n: number): string[] {
  const result: string[] = [];
  const now = new Date();
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    result.push(ym);
  }
  return result;
}

function formatMonthShort(ym: string) {
  const [year, month] = ym.split("-");
  const date = new Date(Number(year), Number(month) - 1, 1);
  return date.toLocaleString("en-US", { month: "short" });
}

function formatMonthLabel(ym: string) {
  const [year, month] = ym.split("-");
  const date = new Date(Number(year), Number(month) - 1, 1);
  return date.toLocaleString("en-US", { month: "short", year: "numeric" });
}

function formatPKR(amount: number) {
  return `PKR ${Math.round(amount).toLocaleString("en-US")}`;
}

function formatCompact(value: number) {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `${Math.round(value / 1_000)}k`;
  return String(Math.round(value));
}

export default function ReportsPanel({
  transactions,
  onSelectMonth,
}: ReportsPanelProps) {
  const [range, setRange] = useState<3 | 6 | 12>(6);
  const [hoveredMonth, setHoveredMonth] = useState<string | null>(null);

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
  const savingsRate =
    totalIncome > 0 ? Math.round((netTotal / totalIncome) * 100) : 0;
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

  const rawMax = Math.max(
    ...monthlyData.flatMap((m) => [m.income, m.expense]),
    100
  );
  const niceMax = Math.ceil(rawMax / 1000) * 1000 || 1000;
  const yTicks = [1, 0.75, 0.5, 0.25, 0].map((f) => niceMax * f);

  const hoveredData = hoveredMonth
    ? monthlyData.find((m) => m.ym === hoveredMonth)
    : null;

  return (
    <div className="space-y-6">
      {/* Header & Range Selector */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <BarChart3 className="h-5 w-5 text-indigo-600" />
            Financial Analytics
          </h2>
          <p className="text-xs text-slate-500">
            Visual trends of your income, expenses, and savings rate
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

      {/* KPI Row */}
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
          <p className="mt-1 text-xs text-slate-500">
            Avg: {formatPKR(avgMonthlyExpense)} / month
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
              Savings Rate
            </span>
            {savingsRate >= 0 ? (
              <PiggyBank className="h-5 w-5 text-indigo-500" />
            ) : (
              <Award className="h-5 w-5 text-rose-500" />
            )}
          </div>
          <p
            className={`mt-2 text-2xl font-bold ${
              savingsRate >= 0 ? "text-indigo-600" : "text-rose-600"
            }`}
          >
            {savingsRate}%
          </p>
          {bestMonth ? (
            <p className="mt-1 text-xs text-slate-500">
              Best: {formatMonthLabel(bestMonth.ym)}
            </p>
          ) : (
            <p className="mt-1 text-xs text-slate-400">
              of income kept
            </p>
          )}
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Grouped Vertical Column Chart */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Income vs Expenses Trend
              </h3>
              <p className="text-xs text-slate-500">
                {hoveredData
                  ? `${formatMonthLabel(hoveredData.ym)}: +${formatPKR(
                      hoveredData.income
                    )} / -${formatPKR(hoveredData.expense)} (Net ${
                      hoveredData.net >= 0 ? "+" : "-"
                    }${formatPKR(Math.abs(hoveredData.net))})`
                  : "Hover or click a month bar for details"}
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" />
                Income
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-sm bg-rose-500" />
                Expenses
              </span>
            </div>
          </div>

          <div className="mt-4 flex gap-2">
            {/* Y-Axis */}
            <div className="flex h-52 flex-col justify-between pr-1 text-right text-[10px] text-slate-400">
              {yTicks.map((t, i) => (
                <span key={i}>{formatCompact(t)}</span>
              ))}
            </div>

            {/* Bars + Gridlines */}
            <div className="relative flex-1">
              <div className="pointer-events-none absolute inset-0 flex flex-col justify-between">
                {yTicks.map((_, i) => (
                  <div
                    key={i}
                    className="w-full border-t border-dashed border-slate-100"
                  />
                ))}
              </div>

              <div className="relative flex h-52 items-end justify-around gap-1.5 px-1">
                {monthlyData.map(({ ym, income, expense }) => {
                  const incH = (income / niceMax) * 100;
                  const expH = (expense / niceMax) * 100;
                  const isHovered = hoveredMonth === ym;

                  return (
                    <button
                      key={ym}
                      type="button"
                      onMouseEnter={() => setHoveredMonth(ym)}
                      onMouseLeave={() => setHoveredMonth(null)}
                      onClick={() => onSelectMonth(ym)}
                      className={`group flex h-full flex-1 flex-col items-center justify-end rounded-lg px-0.5 transition ${
                        isHovered ? "bg-slate-50" : ""
                      }`}
                    >
                      <div className="flex h-full w-full items-end justify-center gap-1">
                        <div
                          className="w-1/2 max-w-[18px] rounded-t-md bg-emerald-500 transition-all duration-300 group-hover:bg-emerald-600"
                          style={{ height: `${Math.max(incH, income > 0 ? 3 : 0)}%` }}
                        />
                        <div
                          className="w-1/2 max-w-[18px] rounded-t-md bg-rose-500 transition-all duration-300 group-hover:bg-rose-600"
                          style={{ height: `${Math.max(expH, expense > 0 ? 3 : 0)}%` }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* X-Axis Labels */}
              <div className="mt-2 flex justify-around px-1">
                {monthlyData.map(({ ym }) => (
                  <span
                    key={ym}
                    className={`flex-1 text-center text-[11px] font-medium ${
                      hoveredMonth === ym ? "text-indigo-600" : "text-slate-500"
                    }`}
                  >
                    {formatMonthShort(ym)}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Interactive Donut Chart for Range */}
        <CategoryChart
          transactions={rangeTransactions}
          title={`Top Categories (${range} Months)`}
        />
      </div>
    </div>
  );
}
