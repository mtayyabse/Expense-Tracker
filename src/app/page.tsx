"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Plus,
  Wallet,
  TrendingUp,
  TrendingDown,
  Pencil,
  Trash2,
  Loader2,
  LayoutDashboard,
  List,
  MessageSquare,
  Calendar,
  Landmark,
  HandCoins,
  Banknote,
  Smartphone,
  BarChart3,
  LogOut,
  ChevronDown,
  X,
} from "lucide-react";
import type { Session } from "@supabase/supabase-js";
import { Account, Loan, Transaction, TransactionInput } from "@/types/transaction";
import { supabaseBrowser } from "@/lib/supabaseBrowser";
import { apiFetch } from "@/lib/apiFetch";
import AuthPage from "@/components/AuthPage";
import TransactionForm from "@/components/TransactionForm";
import CategoryChart from "@/components/CategoryChart";
import MonthlyChart from "@/components/MonthlyChart";
import AccountsPanel from "@/components/AccountsPanel";
import LoansPanel from "@/components/LoansPanel";
import ReportsPanel from "@/components/ReportsPanel";
import AddAccountModal from "@/components/AddAccountModal";
import ChatAssistant from "@/components/ChatAssistant";

type Tab = "overview" | "transactions" | "accounts" | "loans" | "reports";

function formatMonthOption(ym: string) {
  const [year, month] = ym.split("-");
  const date = new Date(Number(year), Number(month) - 1, 1);
  return date.toLocaleString("en-US", { month: "long", year: "numeric" });
}

export default function HomePage() {
  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loans, setLoans] = useState<Loan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>("overview");
  const [typeFilter, setTypeFilter] = useState<"all" | "income" | "expense">(
    "all"
  );
  const currentMonth = new Date().toISOString().slice(0, 7);
  const [selectedMonth, setSelectedMonth] = useState<string>(currentMonth);
  const [showForm, setShowForm] = useState(false);
  const [defaultTxType, setDefaultTxType] = useState<"income" | "expense">(
    "expense"
  );
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [addAccountType, setAddAccountType] = useState<"bank" | "cash" | null>(
    null
  );
  const [showChat, setShowChat] = useState(false);
  const [authModal, setAuthModal] = useState<{
    mode: "signin" | "signup";
    message?: string;
  } | null>(null);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);

  function requireAuth(message: string): boolean {
    if (!session) {
      setAuthModal({ mode: "signup", message });
      return false;
    }
    return true;
  }

  useEffect(() => {
    supabaseBrowser.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setAuthLoading(false);
    });
    const {
      data: { subscription },
    } = supabaseBrowser.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setAuthLoading(false);
    });
    return () => subscription.unsubscribe();
  }, []);

  const fetchTransactions = useCallback(async () => {
    if (!session) return;
    setLoading(true);
    setError(null);
    try {
      const [txRes, accRes, loanRes] = await Promise.all([
        apiFetch("/api/transactions"),
        apiFetch("/api/accounts"),
        apiFetch("/api/loans"),
      ]);
      const txData = await txRes.json();
      if (!txRes.ok) {
        throw new Error(txData.error || "Failed to load transactions");
      }
      setTransactions(txData.transactions ?? []);

      if (accRes.ok) {
        const accData = await accRes.json();
        setAccounts(accData.accounts ?? []);
      }
      if (loanRes.ok) {
        const loanData = await loanRes.json();
        setLoans(loanData.loans ?? []);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load data");
    } finally {
      setLoading(false);
    }
  }, [session]);

  useEffect(() => {
    if (session) {
      fetchTransactions();
    } else {
      setLoading(false);
    }
  }, [session, fetchTransactions]);

  useEffect(() => {
    if (session && activeTab === "overview") {
      apiFetch("/api/accounts")
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => d && setAccounts(d.accounts ?? []))
        .catch(() => {});
      apiFetch("/api/loans")
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => d && setLoans(d.loans ?? []))
        .catch(() => {});
    }
  }, [session, activeTab]);

  function openTransactionModal(txType: "income" | "expense") {
    if (
      !requireAuth(
        `Please sign up first to add ${txType === "income" ? "income" : "an expense"}.`
      )
    ) {
      return;
    }
    setEditingTx(null);
    setDefaultTxType(txType);
    setShowForm(true);
  }

  async function handleSignOut() {
    setShowUserMenu(false);
    await supabaseBrowser.auth.signOut();
    setTransactions([]);
    setAccounts([]);
    setLoans([]);
    setActiveTab("overview");
  }

  async function handleSaveTransaction(input: TransactionInput, id?: string) {
    const url = id ? `/api/transactions/${id}` : "/api/transactions";
    const method = id ? "PUT" : "POST";

    const res = await apiFetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || "Failed to save transaction");
    }

    await fetchTransactions();
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this transaction?")) return;
    try {
      const res = await apiFetch(`/api/transactions/${id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to delete");
      }
      setTransactions((prev) => prev.filter((t) => t.id !== id));
    } catch (err) {
      alert(err instanceof Error ? err.message : "Delete failed");
    }
  }

  const availableMonths = Array.from(
    new Set([
      currentMonth,
      ...transactions
        .map((t) => (t.date ? t.date.slice(0, 7) : ""))
        .filter((ym) => /^\d{4}-\d{2}$/.test(ym)),
    ])
  ).sort((a, b) => b.localeCompare(a));

  const monthFilteredTransactions = transactions.filter((t) =>
    t.date?.startsWith(selectedMonth)
  );

  const totalIncome = monthFilteredTransactions
    .filter((t) => t.type === "income")
    .reduce((sum, t) => sum + Number(t.amount), 0);
  const totalExpense = monthFilteredTransactions
    .filter((t) => t.type === "expense")
    .reduce((sum, t) => sum + Number(t.amount), 0);
  const balance = totalIncome - totalExpense;

  const bankAccounts = accounts.filter((a) => a.account_type !== "cash");
  const cashAccounts = accounts.filter((a) => a.account_type === "cash");
  const totalBankBalance = bankAccounts.reduce(
    (sum, a) => sum + Number(a.balance),
    0
  );
  const totalCashBalance = cashAccounts.reduce(
    (sum, a) => sum + Number(a.balance),
    0
  );
  const totalLentPending = loans
    .filter((l) => l.loan_type === "lent" && l.status === "pending")
    .reduce((sum, l) => sum + Number(l.amount), 0);
  const totalBorrowedPending = loans
    .filter((l) => l.loan_type === "borrowed" && l.status === "pending")
    .reduce((sum, l) => sum + Number(l.amount), 0);
  const allTimeTotal = totalBankBalance + totalCashBalance + totalLentPending;

  const filteredTransactions = monthFilteredTransactions.filter((t) =>
    typeFilter === "all" ? true : t.type === typeFilter
  );

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-slate-500">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-indigo-600" />
        Loading FinTrack AI...
      </div>
    );
  }

  const displayName: string =
    (session?.user.user_metadata?.full_name as string | undefined) ||
    (session?.user.user_metadata?.name as string | undefined) ||
    (session?.user.email ? session.user.email.split("@")[0] : "Account");

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white">
              <Wallet className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-bold text-slate-900 sm:text-lg">
                FinTrack AI
              </h1>
              <p className="hidden text-xs text-slate-500 sm:block">
                Personal Expense & Budget Tracker
              </p>
            </div>
          </div>

          <nav className="hidden items-center gap-1 rounded-xl bg-slate-100 p-1 md:flex">
            {[
              { id: "overview", label: "Dashboard", icon: LayoutDashboard },
              { id: "transactions", label: "Transactions", icon: List },
              { id: "accounts", label: "Accounts", icon: Landmark },
              { id: "loans", label: "Loans", icon: HandCoins },
              { id: "reports", label: "Reports", icon: BarChart3 },
            ].map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => {
                  if (
                    (id === "accounts" || id === "loans") &&
                    !requireAuth(
                      `Please sign up first to manage your ${
                        id === "accounts" ? "bank accounts and cash" : "lent & borrowed money"
                      }.`
                    )
                  ) {
                    return;
                  }
                  setActiveTab(id as Tab);
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                  activeTab === id
                    ? "bg-white text-indigo-600 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Icon className="h-4 w-4" />
                {label}
              </button>
            ))}
          </nav>

          <div className="relative flex items-center gap-2">
            {session ? (
              <>
                <button
                  type="button"
                  onClick={() => setShowUserMenu((prev) => !prev)}
                  className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white py-1.5 pr-3 pl-1.5 text-sm font-medium text-slate-700 shadow-xs transition hover:bg-slate-50"
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-indigo-600 text-xs font-bold uppercase text-white">
                    {displayName[0]}
                  </span>
                  <span className="hidden max-w-[160px] truncate text-xs font-semibold sm:inline">
                    {displayName}
                  </span>
                  <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                </button>

                {showUserMenu && (
                  <>
                    <div
                      className="fixed inset-0 z-30"
                      onClick={() => setShowUserMenu(false)}
                    />
                    <div className="absolute top-12 right-0 z-40 w-60 rounded-2xl border border-slate-200 bg-white p-2 shadow-lg">
                      <div className="border-b border-slate-100 px-3 py-2">
                        <p className="truncate text-sm font-semibold text-slate-900">
                          {displayName}
                        </p>
                        <p className="mt-0.5 truncate text-xs text-slate-500">
                          {session.user.email}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleSignOut}
                        className="mt-1 flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-rose-600 transition hover:bg-rose-50"
                      >
                        <LogOut className="h-4 w-4" />
                        Log Out
                      </button>
                    </div>
                  </>
                )}
              </>
            ) : (
              <button
                type="button"
                onClick={() => setAuthModal({ mode: "signin" })}
                className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-xs transition hover:bg-indigo-700"
              >
                Sign In / Sign Up
              </button>
            )}
          </div>
        </div>

        {/* Mobile Navigation */}
        <div className="flex overflow-x-auto border-t border-slate-100 md:hidden">
          {[
            { id: "overview", label: "Dashboard", icon: LayoutDashboard },
            { id: "transactions", label: "Transactions", icon: List },
            { id: "accounts", label: "Accounts", icon: Landmark },
            { id: "loans", label: "Loans", icon: HandCoins },
            { id: "reports", label: "Reports", icon: BarChart3 },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id as Tab)}
              className={`flex flex-1 items-center justify-center gap-1.5 py-2.5 text-xs font-medium ${
                activeTab === id
                  ? "border-b-2 border-indigo-600 text-indigo-600"
                  : "text-slate-500"
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          ))}
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        {error && (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <strong>Database Notice:</strong> {error}. Make sure you have run{" "}
            <code className="rounded bg-red-100 px-1 py-0.5">
              supabase/schema.sql
            </code>{" "}
            in your Supabase SQL Editor.
          </div>
        )}

        {/* Month Filter Bar */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-medium text-slate-700">
            <Calendar className="h-4 w-4 text-indigo-600" />
            <span>Showing: {formatMonthOption(selectedMonth)}</span>
          </div>
          <div className="flex items-center gap-2">
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              aria-label="Filter by month"
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700 shadow-xs focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              {availableMonths.map((ym) => (
                <option key={ym} value={ym}>
                  {formatMonthOption(ym)}
                </option>
              ))}
            </select>
            {selectedMonth !== currentMonth && (
              <button
                type="button"
                onClick={() => setSelectedMonth(currentMonth)}
                className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
              >
                Current Month
              </button>
            )}
          </div>
        </div>

        {/* Summary Cards */}
        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-indigo-200 bg-indigo-50/60 p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-indigo-700">
                What you have
              </span>
              <Wallet className="h-5 w-5 text-indigo-600" />
            </div>
            <p className="mt-2 text-2xl font-bold text-indigo-950">
              PKR{" "}
              {Math.round(allTimeTotal).toLocaleString("en-US")}
            </p>
            <p className="mt-1 text-xs text-indigo-600/80">
              Banks + Cash + Money Lent
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-500">
                Net Balance ({formatMonthOption(selectedMonth)})
              </span>
              <span
                className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                  balance >= 0
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-rose-50 text-rose-700"
                }`}
              >
                {balance >= 0 ? "Saved" : "Overspent"}
              </span>
            </div>
            <p
              className={`mt-2 text-2xl font-bold ${
                balance >= 0 ? "text-emerald-600" : "text-rose-600"
              }`}
            >
              {balance >= 0 ? "+" : "-"}PKR{" "}
              {Math.round(Math.abs(balance)).toLocaleString("en-US")}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Income − Expenses ({Math.round(totalIncome).toLocaleString("en-US")} −{" "}
              {Math.round(totalExpense).toLocaleString("en-US")})
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-500">
                Total Income
              </span>
              <TrendingUp className="h-5 w-5 text-emerald-500" />
            </div>
            <p className="mt-2 text-2xl font-bold text-emerald-600">
              +PKR {totalIncome.toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-500">
                Total Expenses
              </span>
              <TrendingDown className="h-5 w-5 text-rose-500" />
            </div>
            <p className="mt-2 text-2xl font-bold text-rose-600">
              -PKR {totalExpense.toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
            </p>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20 text-slate-500">
            <Loader2 className="mr-2 h-5 w-5 animate-spin text-indigo-600" />
            Loading your financial data...
          </div>
        ) : (
          <>
            {activeTab === "overview" && (
              <div className="space-y-6">
                {/* Quick Entry Action Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-3.5 shadow-xs">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      Quick Record
                    </p>
                    <p className="text-xs text-slate-500">
                      Log a new income or expense entry in seconds
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openTransactionModal("income")}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-medium text-white shadow-xs transition hover:bg-emerald-700"
                    >
                      <TrendingUp className="h-4 w-4" />
                      Record Income
                    </button>
                    <button
                      type="button"
                      onClick={() => openTransactionModal("expense")}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-sm font-medium text-white shadow-xs transition hover:bg-rose-700"
                    >
                      <TrendingDown className="h-4 w-4" />
                      Record Expense
                    </button>
                  </div>
                </div>

                {/* Bank, Cash & Loans Summary Row */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {/* Bank Accounts & Wallets Card */}
                  <div className="rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-xs">
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setActiveTab("accounts")}
                        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-indigo-600"
                      >
                        <Landmark className="h-4 w-4 text-indigo-500" />
                        Bank Accounts
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (!requireAuth("Please sign up first to add a bank account.")) return;
                          setAddAccountType("bank");
                        }}
                        className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2 py-1 text-xs font-medium text-indigo-600 hover:bg-indigo-100"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Add
                      </button>
                    </div>
                    <p className="mt-2 text-2xl font-bold text-slate-900">
                      PKR{" "}
                      {totalBankBalance.toLocaleString("en-US", {
                        minimumFractionDigits: 0,
                        maximumFractionDigits: 0,
                      })}
                    </p>
                    {bankAccounts.length === 0 ? (
                      <p className="mt-2 text-xs text-slate-400">
                        No bank accounts yet
                      </p>
                    ) : (
                      <div className="mt-3 space-y-1.5 border-t border-slate-100 pt-2.5">
                        {bankAccounts.map((acc) => (
                          <div
                            key={acc.id}
                            className="flex items-center justify-between text-xs"
                          >
                            <span className="inline-flex items-center gap-1.5 truncate text-slate-600">
                              {acc.account_type === "wallet" ? (
                                <Smartphone className="h-3.5 w-3.5 shrink-0 text-amber-500" />
                              ) : (
                                <Landmark className="h-3.5 w-3.5 shrink-0 text-indigo-500" />
                              )}
                              <span className="truncate">{acc.name}</span>
                            </span>
                            <span className="shrink-0 font-medium text-slate-800">
                              PKR{" "}
                              {Number(acc.balance).toLocaleString("en-US", {
                                minimumFractionDigits: 0,
                                maximumFractionDigits: 0,
                              })}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Cash Card */}
                  <div className="rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-xs">
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setActiveTab("accounts")}
                        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-emerald-600"
                      >
                        <Banknote className="h-4 w-4 text-emerald-500" />
                        Cash in Hand
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (!requireAuth("Please sign up first to add cash.")) return;
                          setAddAccountType("cash");
                        }}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2 py-1 text-xs font-medium text-emerald-600 hover:bg-emerald-100"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Add
                      </button>
                    </div>
                    <p className="mt-2 text-2xl font-bold text-slate-900">
                      PKR{" "}
                      {totalCashBalance.toLocaleString("en-US", {
                        minimumFractionDigits: 0,
                        maximumFractionDigits: 0,
                      })}
                    </p>
                    {cashAccounts.length === 0 ? (
                      <p className="mt-2 text-xs text-slate-400">
                        No cash added yet
                      </p>
                    ) : (
                      <div className="mt-3 space-y-1.5 border-t border-slate-100 pt-2.5">
                        {cashAccounts.map((acc) => (
                          <div
                            key={acc.id}
                            className="flex items-center justify-between text-xs"
                          >
                            <span className="inline-flex items-center gap-1.5 truncate text-slate-600">
                              <Banknote className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                              <span className="truncate">{acc.name}</span>
                            </span>
                            <span className="shrink-0 font-medium text-slate-800">
                              PKR{" "}
                              {Number(acc.balance).toLocaleString("en-US", {
                                minimumFractionDigits: 0,
                                maximumFractionDigits: 0,
                              })}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setActiveTab("loans")}
                    className="rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-xs transition hover:border-emerald-300"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-slate-500">
                        Money Lent (Receivable)
                      </span>
                      <HandCoins className="h-5 w-5 text-emerald-500" />
                    </div>
                    <p className="mt-2 text-2xl font-bold text-emerald-600">
                      PKR{" "}
                      {totalLentPending.toLocaleString("en-US", {
                        minimumFractionDigits: 0,
                        maximumFractionDigits: 0,
                      })}
                    </p>
                    <p className="mt-2 text-xs text-slate-500">
                      {
                        loans.filter(
                          (l) => l.loan_type === "lent" && l.status === "pending"
                        ).length
                      }{" "}
                      pending receivable(s) — click to manage
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab("loans")}
                    className="rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-xs transition hover:border-rose-300"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-slate-500">
                        Money Borrowed (Payable)
                      </span>
                      <HandCoins className="h-5 w-5 text-rose-500" />
                    </div>
                    <p className="mt-2 text-2xl font-bold text-rose-600">
                      PKR{" "}
                      {totalBorrowedPending.toLocaleString("en-US", {
                        minimumFractionDigits: 0,
                        maximumFractionDigits: 0,
                      })}
                    </p>
                    <p className="mt-2 text-xs text-slate-500">
                      {
                        loans.filter(
                          (l) =>
                            l.loan_type === "borrowed" && l.status === "pending"
                        ).length
                      }{" "}
                      pending payable(s) — click to manage
                    </p>
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                  <MonthlyChart
                    transactions={transactions}
                    selectedMonth={selectedMonth}
                    onSelectMonth={setSelectedMonth}
                  />
                  <CategoryChart transactions={monthFilteredTransactions} />
                </div>
              </div>
            )}

            {activeTab === "transactions" && (
              <div className="rounded-2xl border border-slate-200 bg-white shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
                  <div className="flex flex-wrap items-center gap-3">
                    <h2 className="text-base font-semibold text-slate-900">
                      All Transactions ({filteredTransactions.length})
                    </h2>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openTransactionModal("income")}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-100"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Add Income
                      </button>
                      <button
                        type="button"
                        onClick={() => openTransactionModal("expense")}
                        className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-100"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Add Expense
                      </button>
                    </div>
                  </div>
                  <div className="flex gap-1 rounded-xl bg-slate-100 p-1">
                    {(["all", "income", "expense"] as const).map((f) => (
                      <button
                        key={f}
                        onClick={() => setTypeFilter(f)}
                        className={`rounded-lg px-3 py-1 text-xs font-medium capitalize ${
                          typeFilter === f
                            ? "bg-white text-slate-900 shadow-xs"
                            : "text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        {f}
                      </button>
                    ))}
                  </div>
                </div>

                {filteredTransactions.length === 0 ? (
                  <div className="p-8 text-center text-sm text-slate-500">
                    No transactions found. Click &ldquo;Add&rdquo; to create your
                    first entry.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {filteredTransactions.map((tx) => (
                      <div
                        key={tx.id}
                        className="flex items-center justify-between gap-4 px-5 py-3.5 hover:bg-slate-50/70"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <p className="truncate text-sm font-medium text-slate-900">
                              {tx.category}
                            </p>
                          </div>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {tx.date}
                            {tx.notes ? ` • ${tx.notes}` : ""}
                          </p>
                        </div>

                        <div className="flex items-center gap-3">
                          <span
                            className={`text-sm font-semibold ${
                              tx.type === "income"
                                ? "text-emerald-600"
                                : "text-rose-600"
                            }`}
                          >
                            {tx.type === "income" ? "+" : "-"}PKR{" "}
                            {Number(tx.amount).toLocaleString("en-US", {
                              minimumFractionDigits: 0,
                              maximumFractionDigits: 0,
                            })}
                          </span>

                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => {
                                setEditingTx(tx);
                                setShowForm(true);
                              }}
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-indigo-600"
                              aria-label="Edit transaction"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => handleDelete(tx.id)}
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-rose-600"
                              aria-label="Delete transaction"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === "accounts" && <AccountsPanel />}

            {activeTab === "loans" && <LoansPanel />}

            {activeTab === "reports" && (
              <ReportsPanel
                transactions={transactions}
                onSelectMonth={(ym) => {
                  setSelectedMonth(ym);
                  setActiveTab("overview");
                }}
              />
            )}
          </>
        )}
      </main>

      {/* Floating AI Assistant Popup & Button */}
      <div className="fixed right-5 bottom-5 z-40 flex flex-col items-end gap-3">
        {showChat && (
          <div className="w-[calc(100vw-2.5rem)] max-w-md">
            <ChatAssistant
              onClose={() => setShowChat(false)}
              onDataChanged={() => {
                fetchTransactions();
              }}
            />
          </div>
        )}
        <button
          type="button"
          onClick={() => {
            if (!showChat && !requireAuth("Please sign up first to chat with FinBuddy AI.")) {
              return;
            }
            setShowChat((prev) => !prev);
          }}
          className="inline-flex items-center gap-2 rounded-full bg-indigo-600 px-5 py-3 text-sm font-medium text-white shadow-lg transition hover:scale-105 hover:bg-indigo-700 focus:outline-none focus:ring-4 focus:ring-indigo-500/30"
          aria-label={showChat ? "Close AI Assistant" : "Open AI Assistant"}
          title="FinBuddy AI Assistant"
        >
          {showChat ? (
            <>
              <X className="h-5 w-5" />
              <span>Close Chat</span>
            </>
          ) : (
            <>
              <MessageSquare className="h-5 w-5" />
              <span>Ask AI Assistant</span>
            </>
          )}
        </button>
      </div>

      {authModal && (
        <AuthPage
          initialMode={authModal.mode}
          promptMessage={authModal.message}
          onClose={() => setAuthModal(null)}
        />
      )}

      {addAccountType && (
        <AddAccountModal
          defaultType={addAccountType}
          onAdded={async () => {
            await fetchTransactions();
          }}
          onClose={() => setAddAccountType(null)}
        />
      )}

      {showForm && (
        <TransactionForm
          initialData={editingTx}
          defaultType={defaultTxType}
          onSave={handleSaveTransaction}
          onClose={() => {
            setShowForm(false);
            setEditingTx(null);
          }}
        />
      )}
    </div>
  );
}
