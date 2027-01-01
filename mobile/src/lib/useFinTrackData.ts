import { useCallback, useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { apiFetch } from './api';
import { subscribeToUserData } from './realtime';
import type { Account, Loan, Transaction, Transfer } from '../types';

export function useFinTrackData(session: Session | null) {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loans, setLoans] = useState<Loan[]>([]);
  const [transfers, setTransfers] = useState<Transfer[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async (isManual = false) => {
    if (!session) return;
    if (isManual) setRefreshing(true);
    else setLoading(true);
    setError(null);

    try {
      const [tx, acc, ln, tr] = await Promise.all([
        apiFetch<{ transactions: Transaction[] }>('/api/transactions'),
        apiFetch<{ accounts: Account[] }>('/api/accounts'),
        apiFetch<{ loans: Loan[] }>('/api/loans'),
        apiFetch<{ transfers: Transfer[] }>('/api/transfers'),
      ]);
      setTransactions(tx.transactions ?? []);
      setAccounts(acc.accounts ?? []);
      setLoans(ln.loans ?? []);
      setTransfers(tr.transfers ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load data');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [session]);

  useEffect(() => {
    if (!session) {
      setTransactions([]);
      setAccounts([]);
      setLoans([]);
      setTransfers([]);
      return;
    }
    refresh();
    let debounceTimer: ReturnType<typeof setTimeout> | null = null;
    const unsubscribe = subscribeToUserData(session.user.id, () => {
      if (debounceTimer) clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => refresh(), 250);
    });
    return () => {
      if (debounceTimer) clearTimeout(debounceTimer);
      unsubscribe();
    };
  }, [session, refresh]);

  return {
    transactions,
    accounts,
    loans,
    transfers,
    loading,
    refreshing,
    error,
    refresh,
  };
}
