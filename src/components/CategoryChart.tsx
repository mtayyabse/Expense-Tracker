"use client";

import { useState } from "react";
import { Transaction } from "@/types/transaction";

interface CategoryChartProps {
  transactions: Transaction[];
  title?: string;
}

const SLICE_COLORS = [
  "#6366f1", // indigo-500
  "#f43f5e", // rose-500
  "#f59e0b", // amber-500
  "#10b981", // emerald-500
  "#06b6d4", // cyan-500
  "#8b5cf6", // violet-500
  "#ec4899", // pink-500
  "#64748b", // slate-500
];

function formatPKR(amount: number) {
  return `PKR ${Math.round(amount).toLocaleString("en-US")}`;
}

export default function CategoryChart({
  transactions,
  title = "Spending by Category",
}: CategoryChartProps) {
  const [hovered, setHovered] = useState<string | null>(null);

  const expenses = transactions.filter((t) => t.type === "expense");
  const totalExpense = expenses.reduce((sum, t) => sum + Number(t.amount), 0);

  const byCategory = expenses.reduce<Record<string, number>>((acc, t) => {
    acc[t.category] = (acc[t.category] || 0) + Number(t.amount);
    return acc;
  }, {});

  const sorted = Object.entries(byCategory).sort((a, b) => b[1] - a[1]);

  if (sorted.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <h3 className="text-base font-semibold text-slate-900">{title}</h3>
        <div className="mt-8 flex flex-col items-center justify-center py-6 text-center">
          <div className="h-28 w-28 rounded-full border-[14px] border-slate-100" />
          <p className="mt-4 text-sm text-slate-500">
            No expense data yet. Record an expense to see your breakdown.
          </p>
        </div>
      </div>
    );
  }

  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  let cumulative = 0;

  const hoveredEntry = hovered
    ? sorted.find(([cat]) => cat === hovered)
    : null;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
      <div className="mb-5 flex items-center justify-between">
        <h3 className="text-base font-semibold text-slate-900">{title}</h3>
        <span className="text-xs font-medium text-slate-500">
          {sorted.length} {sorted.length === 1 ? "category" : "categories"}
        </span>
      </div>

      <div className="flex flex-col items-center gap-6 sm:flex-row">
        {/* SVG Donut Chart */}
        <div className="relative h-44 w-44 shrink-0">
          <svg viewBox="0 0 160 160" className="h-full w-full -rotate-90">
            <circle
              cx="80"
              cy="80"
              r={radius}
              fill="none"
              stroke="#f1f5f9"
              strokeWidth="22"
            />
            {sorted.map(([category, amount], idx) => {
              const fraction = totalExpense > 0 ? amount / totalExpense : 0;
              const dashLength = fraction * circumference;
              const dashOffset = -cumulative * circumference;
              cumulative += fraction;
              const isHovered = hovered === category;
              const color = SLICE_COLORS[idx % SLICE_COLORS.length];

              return (
                <circle
                  key={category}
                  cx="80"
                  cy="80"
                  r={radius}
                  fill="none"
                  stroke={color}
                  strokeWidth={isHovered ? 26 : 22}
                  strokeDasharray={`${dashLength} ${circumference}`}
                  strokeDashoffset={dashOffset}
                  className="cursor-pointer transition-all duration-200"
                  opacity={hovered && !isHovered ? 0.35 : 1}
                  onMouseEnter={() => setHovered(category)}
                  onMouseLeave={() => setHovered(null)}
                />
              );
            })}
          </svg>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-4 text-center">
            <span className="text-[11px] font-medium text-slate-400">
              {hoveredEntry ? hoveredEntry[0] : "Total Spent"}
            </span>
            <span className="mt-0.5 text-sm font-bold text-slate-900">
              {formatPKR(hoveredEntry ? hoveredEntry[1] : totalExpense)}
            </span>
            {hoveredEntry && (
              <span className="text-[11px] font-semibold text-indigo-600">
                {((hoveredEntry[1] / totalExpense) * 100).toFixed(0)}%
              </span>
            )}
          </div>
        </div>

        {/* Legend */}
        <div className="w-full flex-1 space-y-2.5">
          {sorted.map(([category, amount], idx) => {
            const pct = totalExpense > 0 ? (amount / totalExpense) * 100 : 0;
            const color = SLICE_COLORS[idx % SLICE_COLORS.length];
            const isHovered = hovered === category;

            return (
              <div
                key={category}
                onMouseEnter={() => setHovered(category)}
                onMouseLeave={() => setHovered(null)}
                className={`cursor-pointer rounded-lg px-2 py-1 transition ${
                  isHovered ? "bg-slate-50" : ""
                }`}
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-2 font-medium text-slate-700">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: color }}
                    />
                    {category}
                  </span>
                  <span className="font-semibold text-slate-800">
                    {formatPKR(amount)}{" "}
                    <span className="font-normal text-slate-400">
                      ({pct.toFixed(0)}%)
                    </span>
                  </span>
                </div>
                <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${Math.min(pct, 100)}%`,
                      backgroundColor: color,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
