"use client";

import { useState, useEffect, useCallback } from "react";
import {
  HandCoins,
  CheckCircle2,
  Clock,
  Trash2,
  Loader2,
  Plus,
} from "lucide-react";
import { Loan, LoanType } from "@/types/transaction";
import { apiFetch } from "@/lib/apiFetch";

function formatPKR(amount: number) {
  return `PKR ${Math.round(Number(amount)).toLocaleString("en-US")}`;
}

export default function LoansPanel() {
  const [loans, setLoans] = useState<Loan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [personName, setPersonName] = useState("");
  const [loanType, setLoanType] = useState<LoanType>("lent");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [submitting, setSubmitting] = useState(false);

  const loadLoans = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch("/api/loans");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load loans");
      setLoans(data.loans ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load loans");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLoans();
  }, [loadLoans]);

  async function handleAddLoan(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!personName.trim()) return;
    const amt = Number(amount);
    if (!Number.isFinite(amt) || amt <= 0) {
      setError("Enter a valid positive amount.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiFetch("/api/loans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          person_name: personName.trim(),
          loan_type: loanType,
          amount: amt,
          date,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to add loan");
      setPersonName("");
      setAmount("");
      await loadLoans();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add loan");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggleStatus(loan: Loan) {
    const nextStatus = loan.status === "pending" ? "settled" : "pending";
    try {
      const res = await apiFetch(`/api/loans/${loan.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to update status");
      }
      await loadLoans();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed");
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this loan record?")) return;
    try {
      const res = await apiFetch(`/api/loans/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to delete");
      }
      setLoans((prev) => prev.filter((l) => l.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed");
    }
  }

  const totalLentPending = loans
    .filter((l) => l.loan_type === "lent" && l.status === "pending")
    .reduce((sum, l) => sum + Number(l.amount), 0);

  const totalBorrowedPending = loans
    .filter((l) => l.loan_type === "borrowed" && l.status === "pending")
    .reduce((sum, l) => sum + Number(l.amount), 0);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16 text-slate-500">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-indigo-600" />
        Loading loans...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-sm font-medium text-slate-500">
            Money Lent (Pending Receivable)
          </p>
          <p className="mt-2 text-2xl font-bold text-emerald-600">
            {formatPKR(totalLentPending)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-sm font-medium text-slate-500">
            Money Borrowed (Pending Payable)
          </p>
          <p className="mt-2 text-2xl font-bold text-rose-600">
            {formatPKR(totalBorrowedPending)}
          </p>
        </div>
      </div>

      {/* Add Loan Form */}
      <form
        onSubmit={handleAddLoan}
        className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
      >
        <h3 className="flex items-center gap-2 text-base font-semibold text-slate-900">
          <Plus className="h-4 w-4 text-indigo-600" />
          Record Lent / Borrowed Money
        </h3>

        <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1 sm:max-w-xs">
          {(["lent", "borrowed"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setLoanType(t)}
              className={`rounded-lg py-1.5 text-sm font-medium capitalize transition ${
                loanType === t
                  ? t === "lent"
                    ? "bg-white text-emerald-600 shadow-xs"
                    : "bg-white text-rose-600 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {t === "lent" ? "I Lent" : "I Borrowed"}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Person Name
            </label>
            <input
              type="text"
              value={personName}
              onChange={(e) => setPersonName(e.target.value)}
              placeholder="e.g., Ali"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              required
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Amount (PKR)
            </label>
            <input
              type="number"
              step="1"
              min="1"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              required
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Date
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              required
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          Save Record
        </button>
      </form>

      {/* Loans List */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="border-b border-slate-100 px-5 py-4">
          <h3 className="flex items-center gap-2 text-base font-semibold text-slate-900">
            <HandCoins className="h-4 w-4 text-indigo-600" />
            All Lent & Borrowed Records ({loans.length})
          </h3>
        </div>

        {loans.length === 0 ? (
          <p className="p-6 text-center text-sm text-slate-500">
            No loan records yet.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {loans.map((loan) => (
              <div
                key={loan.id}
                className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-slate-900">
                      {loan.person_name}
                    </p>
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium capitalize ${
                        loan.loan_type === "lent"
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-rose-50 text-rose-700"
                      }`}
                    >
                      {loan.loan_type === "lent" ? "Lent" : "Borrowed"}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium capitalize ${
                        loan.status === "settled"
                          ? "bg-slate-100 text-slate-600"
                          : "bg-amber-50 text-amber-700"
                      }`}
                    >
                      {loan.status === "settled" ? (
                        <CheckCircle2 className="h-3 w-3" />
                      ) : (
                        <Clock className="h-3 w-3" />
                      )}
                      {loan.status}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500">{loan.date}</p>
                </div>

                <div className="flex items-center gap-3">
                  <span
                    className={`text-sm font-bold ${
                      loan.status === "settled"
                        ? "text-slate-400 line-through"
                        : loan.loan_type === "lent"
                        ? "text-emerald-600"
                        : "text-rose-600"
                    }`}
                  >
                    {formatPKR(loan.amount)}
                  </span>

                  <button
                    onClick={() => handleToggleStatus(loan)}
                    className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    {loan.status === "pending" ? "Mark Settled" : "Reopen"}
                  </button>

                  <button
                    onClick={() => handleDelete(loan.id)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-rose-600"
                    aria-label="Delete loan"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
