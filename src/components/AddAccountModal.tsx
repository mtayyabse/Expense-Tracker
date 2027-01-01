"use client";

import { useState } from "react";
import { X, Loader2 } from "lucide-react";
import { AccountType } from "@/types/transaction";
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

interface AddAccountModalProps {
  defaultType?: AccountType;
  onAdded: () => Promise<void>;
  onClose: () => void;
}

export default function AddAccountModal({
  defaultType = "bank",
  onAdded,
  onClose,
}: AddAccountModalProps) {
  const [accountType, setAccountType] = useState<AccountType>(defaultType);
  const [selectedBank, setSelectedBank] = useState(PAKISTANI_BANKS[0]);
  const [selectedWallet, setSelectedWallet] = useState(PAKISTANI_WALLETS[0]);
  const [name, setName] = useState("");
  const [balance, setBalance] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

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

    setSubmitting(true);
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
      await onAdded();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add account");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">
            {accountType === "cash"
              ? "Add Cash"
              : accountType === "wallet"
              ? "Add Mobile Wallet"
              : "Add Bank Account"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {error && (
          <div className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-100 p-1">
            {(
              [
                { id: "bank", label: "Bank" },
                { id: "cash", label: "Cash" },
                { id: "wallet", label: "Wallet" },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setAccountType(t.id)}
                className={`rounded-lg py-2 text-sm font-medium transition ${
                  accountType === t.id
                    ? "bg-white text-indigo-600 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {accountType === "bank" ? (
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Select Pakistani Bank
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
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Select Mobile Wallet
              </label>
              <select
                value={selectedWallet}
                onChange={(e) => setSelectedWallet(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                {PAKISTANI_WALLETS.map((w) => (
                  <option key={w} value={w}>
                    {w}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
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

          {((accountType === "bank" && selectedBank === "Other") ||
            (accountType === "wallet" && selectedWallet === "Other")) && (
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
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
            <label className="mb-1 block text-sm font-medium text-slate-700">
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

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              Add Account
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
