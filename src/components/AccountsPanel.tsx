"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Landmark,
  Banknote,
  Smartphone,
  ArrowRightLeft,
  Plus,
  Trash2,
  Loader2,
} from "lucide-react";
import { Account, AccountType, Transfer } from "@/types/transaction";
import { apiFetch } from "@/lib/apiFetch";

const PAKISTANI_BANKS = [
  "HBL (Habib Bank Limited)",
  "Meezan Bank",
  "UBL (United Bank Limited)",
  "MCB Bank",
  "Allied Bank (ABL)",
  "Bank Alfalah",
  "National Bank of Pakistan (NBP)",
  "Bank Al Habib",
  "Faysal Bank",
  "Askari Bank",
  "HabibMetro Bank",
  "Standard Chartered Pakistan",
  "Bank of Punjab (BOP)",
  "Bank of Khyber (BOK)",
  "JS Bank",
  "Soneri Bank",
  "Dubai Islamic Bank Pakistan",
  "Al Baraka Bank Pakistan",
  "BankIslami Pakistan",
  "Sindh Bank",
  "Samba Bank",
  "Bank Makramah (Summit Bank)",
  "Silkbank",
  "First Women Bank",
  "Other",
];

const PAKISTANI_WALLETS = [
  "JazzCash",
  "EasyPaisa",
  "SadaPay",
  "NayaPay",
  "UPaisa",
  "Zindigi",
  "Other",
];

function formatPKR(amount: number) {
  return `PKR ${Math.round(Number(amount)).toLocaleString("en-US")}`;
}

export default function AccountsPanel() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [transfers, setTransfers] = useState<Transfer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Add account state
  const [name, setName] = useState("");
  const [selectedBank, setSelectedBank] = useState(PAKISTANI_BANKS[0]);
  const [selectedWallet, setSelectedWallet] = useState(PAKISTANI_WALLETS[0]);
  const [accountType, setAccountType] = useState<AccountType>("bank");
  const [balance, setBalance] = useState("");
  const [addingAccount, setAddingAccount] = useState(false);

  // Transfer state
  const [fromId, setFromId] = useState("");
  const [toId, setToId] = useState("");
  const [transferAmount, setTransferAmount] = useState("");
  const [transferDate, setTransferDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [transferNotes, setTransferNotes] = useState("");
  const [transferring, setTransferring] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [accRes, trRes] = await Promise.all([
        apiFetch("/api/accounts"),
        apiFetch("/api/transfers"),
      ]);
      const accData = await accRes.json();
      const trData = await trRes.json();
      if (!accRes.ok) throw new Error(accData.error || "Failed to load accounts");
      if (!trRes.ok) throw new Error(trData.error || "Failed to load transfers");

      const list: Account[] = accData.accounts ?? [];
      setAccounts(list);
      setTransfers(trData.transfers ?? []);
      if (list.length >= 2) {
        setFromId((prev) => prev || list[0].id);
        setToId((prev) => prev || list[1].id);
      } else if (list.length === 1) {
        setFromId((prev) => prev || list[0].id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load accounts");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleAddAccount(e: React.FormEvent) {
    e.preventDefault();
    const resolvedName =
      accountType === "bank"
        ? selectedBank === "Other"
          ? name.trim()
          : selectedBank
        : accountType === "wallet"
        ? selectedWallet === "Other"
          ? name.trim()
          : selectedWallet
        : name.trim() || "Cash in Hand";

    if (!resolvedName) {
      setError("Please enter an account name.");
      return;
    }
    setAddingAccount(true);
    setError(null);
    try {
      const res = await apiFetch("/api/accounts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: resolvedName,
          account_type: accountType,
          balance: Number(balance || 0),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to add account");
      setName("");
      setBalance("");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add account");
    } finally {
      setAddingAccount(false);
    }
  }

  async function handleDeleteAccount(id: string) {
    if (!confirm("Delete this account and its transfer history?")) return;
    try {
      const res = await apiFetch(`/api/accounts/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to delete account");
      }
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete account");
    }
  }

  async function handleTransfer(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!fromId || !toId || fromId === toId) {
      setError("Please select two different accounts.");
      return;
    }
    const amt = Number(transferAmount);
    if (!Number.isFinite(amt) || amt <= 0) {
      setError("Enter a valid positive transfer amount.");
      return;
    }

    setTransferring(true);
    try {
      const res = await apiFetch("/api/transfers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          from_account_id: fromId,
          to_account_id: toId,
          amount: amt,
          date: transferDate,
          notes: transferNotes.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Transfer failed");
      setTransferAmount("");
      setTransferNotes("");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Transfer failed");
    } finally {
      setTransferring(false);
    }
  }

  const totalBalance = accounts.reduce((sum, a) => sum + Number(a.balance), 0);
  const getAccountName = (id: string) =>
    accounts.find((a) => a.id === id)?.name ?? "Unknown";

  const typeIcon = (t: AccountType) => {
    if (t === "bank") return <Landmark className="h-5 w-5 text-indigo-600" />;
    if (t === "cash") return <Banknote className="h-5 w-5 text-emerald-600" />;
    return <Smartphone className="h-5 w-5 text-amber-600" />;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16 text-slate-500">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-indigo-600" />
        Loading accounts...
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

      {/* Accounts Overview */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-slate-900">
            Bank Accounts & Cash
          </h2>
          <span className="text-sm font-semibold text-indigo-600">
            Total: {formatPKR(totalBalance)}
          </span>
        </div>

        {accounts.length === 0 ? (
          <p className="text-sm text-slate-500">
            No accounts yet. Add your bank accounts, cash, or mobile wallets below.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {accounts.map((acc) => (
              <div
                key={acc.id}
                className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/60 p-4"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white shadow-xs">
                    {typeIcon(acc.account_type)}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {acc.name}
                    </p>
                    <p className="text-xs capitalize text-slate-500">
                      {acc.account_type}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-slate-900">
                    {formatPKR(acc.balance)}
                  </span>
                  <button
                    onClick={() => handleDeleteAccount(acc.id)}
                    className="rounded-lg p-1 text-slate-400 hover:bg-slate-200 hover:text-rose-600"
                    aria-label="Delete account"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add Account & Transfer Forms */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <form
          onSubmit={handleAddAccount}
          className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
        >
          <h3 className="flex items-center gap-2 text-base font-semibold text-slate-900">
            <Plus className="h-4 w-4 text-indigo-600" />
            Add Account / Cash Wallet
          </h3>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">
                Type
              </label>
              <select
                value={accountType}
                onChange={(e) => setAccountType(e.target.value as AccountType)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                <option value="bank">Bank Account</option>
                <option value="cash">Cash</option>
                <option value="wallet">Mobile Wallet (JazzCash/EasyPaisa)</option>
              </select>
            </div>

            {accountType === "bank" ? (
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Select Bank
                </label>
                <select
                  value={selectedBank}
                  onChange={(e) => setSelectedBank(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                >
                  {PAKISTANI_BANKS.map((bank) => (
                    <option key={bank} value={bank}>
                      {bank}
                    </option>
                  ))}
                </select>
              </div>
            ) : accountType === "wallet" ? (
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Select Wallet
                </label>
                <select
                  value={selectedWallet}
                  onChange={(e) => setSelectedWallet(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                >
                  {PAKISTANI_WALLETS.map((wallet) => (
                    <option key={wallet} value={wallet}>
                      {wallet}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Cash Label
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Cash in Hand"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>
            )}
          </div>

          {((accountType === "bank" && selectedBank === "Other") ||
            (accountType === "wallet" && selectedWallet === "Other")) && (
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">
                Custom Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter bank or wallet name"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                required
              />
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Current Balance (PKR)
            </label>
            <input
              type="number"
              step="0.01"
              value={balance}
              onChange={(e) => setBalance(e.target.value)}
              placeholder="0.00"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <button
            type="submit"
            disabled={addingAccount}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
          >
            {addingAccount && <Loader2 className="h-4 w-4 animate-spin" />}
            Add Account
          </button>
        </form>

        <form
          onSubmit={handleTransfer}
          className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
        >
          <h3 className="flex items-center gap-2 text-base font-semibold text-slate-900">
            <ArrowRightLeft className="h-4 w-4 text-indigo-600" />
            Transfer Between Accounts / Cash
          </h3>

          {accounts.length < 2 ? (
            <p className="text-sm text-slate-500">
              Add at least 2 accounts (e.g., a Bank Account and Cash) to transfer
              money between them.
            </p>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    From
                  </label>
                  <select
                    value={fromId}
                    onChange={(e) => setFromId(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  >
                    {accounts.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name} ({formatPKR(a.balance)})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    To
                  </label>
                  <select
                    value={toId}
                    onChange={(e) => setToId(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  >
                    {accounts.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name} ({formatPKR(a.balance)})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Amount (PKR)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={transferAmount}
                    onChange={(e) => setTransferAmount(e.target.value)}
                    placeholder="0.00"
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
                    value={transferDate}
                    onChange={(e) => setTransferDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Notes (optional)
                </label>
                <input
                  type="text"
                  value={transferNotes}
                  onChange={(e) => setTransferNotes(e.target.value)}
                  placeholder="e.g., ATM withdrawal"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <button
                type="submit"
                disabled={transferring}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
              >
                {transferring && <Loader2 className="h-4 w-4 animate-spin" />}
                Transfer Money
              </button>
            </>
          )}
        </form>
      </div>

      {/* Transfer History */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="border-b border-slate-100 px-5 py-4">
          <h3 className="text-base font-semibold text-slate-900">
            Transfer History ({transfers.length})
          </h3>
        </div>
        {transfers.length === 0 ? (
          <p className="p-5 text-sm text-slate-500">No transfers recorded yet.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {transfers.map((tr) => (
              <div
                key={tr.id}
                className="flex items-center justify-between px-5 py-3.5 text-sm"
              >
                <div>
                  <p className="font-medium text-slate-900">
                    {getAccountName(tr.from_account_id)}{" "}
                    <span className="text-slate-400">→</span>{" "}
                    {getAccountName(tr.to_account_id)}
                  </p>
                  <p className="text-xs text-slate-500">
                    {tr.date}
                    {tr.notes ? ` • ${tr.notes}` : ""}
                  </p>
                </div>
                <span className="font-semibold text-indigo-600">
                  {formatPKR(tr.amount)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
