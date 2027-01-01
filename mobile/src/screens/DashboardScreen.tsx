import React, { useMemo, useState } from 'react';
import {RefreshControl, ScrollView, Text, TouchableOpacity, View} from 'react-native';
import { COLORS, formatPKR, shared } from '../lib/theme';
import { EmptyState, ErrorBanner, Loading, Pill, Segmented } from '../components/Ui';
import type { Account, Loan, Transaction, Transfer } from '../types';

export type TabKey = 'dashboard' | 'transactions' | 'accounts' | 'loans' | 'chat';

interface Props {
  transactions: Transaction[];
  accounts: Account[];
  loans: Loan[];
  transfers: Transfer[];
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  onRefresh: () => void;
  onAddTransaction: (type: 'income' | 'expense') => void;
  onNavigate: (tab: TabKey) => void;
}

export default function DashboardScreen({
  transactions,
  accounts,
  loans,
  transfers,
  loading,
  refreshing,
  error,
  onRefresh,
  onAddTransaction,
  onNavigate,
}: Props) {
  const [selectedMonth, setSelectedMonth] = useState(new Date().toISOString().slice(0, 7));

  const availableMonths = useMemo(
    () =>
      Array.from(
        new Set([
          new Date().toISOString().slice(0, 7),
          ...transactions.map((t) => (t.date || '').slice(0, 7)).filter((ym) => /^\d{4}-\d{2}$/.test(ym)),
        ])
      ).sort((a, b) => b.localeCompare(a)),
    [transactions]
  );

  const monthTx = transactions.filter((t) => t.date?.startsWith(selectedMonth));
  const income = monthTx.filter((t) => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0);
  const expense = monthTx.filter((t) => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0);
  const balance = income - expense;

  const totalBank = accounts
    .filter((a) => a.account_type !== 'cash')
    .reduce((s, a) => s + Number(a.balance), 0);
  const totalCash = accounts
    .filter((a) => a.account_type === 'cash')
    .reduce((s, a) => s + Number(a.balance), 0);
  const lent = loans
    .filter((l) => l.loan_type === 'lent' && l.status === 'pending')
    .reduce((s, l) => s + Number(l.amount), 0);
  const borrowed = loans
    .filter((l) => l.loan_type === 'borrowed' && l.status === 'pending')
    .reduce((s, l) => s + Number(l.amount), 0);
  const whatYouHave = totalBank + totalCash + lent;

  return (
    <ScrollView
      style={shared.screen}
      contentContainerStyle={shared.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.indigo} />}
    >
      <Text style={shared.title}>Dashboard</Text>
      <ErrorBanner message={error} />

      <View style={shared.card}>
        <Text style={shared.label}>Showing Month</Text>
        <Segmented
          value={selectedMonth}
          onChange={setSelectedMonth}
          options={Array.from(new Set([selectedMonth, ...availableMonths.slice(0, 2)])).map((ym) => {
            const [y, m] = ym.split('-');
            const label = new Date(Number(y), Number(m) - 1, 1).toLocaleString('en-US', {
              month: 'short',
              year: 'numeric',
            });
            return { value: ym, label };
          })}
        />
      </View>

      <View style={[shared.card, { backgroundColor: COLORS.indigoSoft, borderColor: '#c7d2fe' }]}>
        <Text style={{ fontSize: 12, fontWeight: '600', color: COLORS.indigo }}>What You Have</Text>
        <Text style={{ fontSize: 27, fontWeight: '800', color: '#1e1b4b', marginTop: 4 }}>
          {formatPKR(whatYouHave)}
        </Text>
        <Text style={{ fontSize: 11, color: COLORS.muted, marginTop: 4 }}>
          Banks + Cash + Money Lent
        </Text>
      </View>

      <View style={{ flexDirection: 'row', gap: 12 }}>
        <View style={[shared.card, { flex: 1 }]}>
          <Text style={shared.label}>Income</Text>
          <Text style={{ fontSize: 17, fontWeight: '700', color: COLORS.emerald }}>+{formatPKR(income)}</Text>
        </View>
        <View style={[shared.card, { flex: 1 }]}>
          <Text style={shared.label}>Expenses</Text>
          <Text style={{ fontSize: 17, fontWeight: '700', color: COLORS.rose }}>-{formatPKR(expense)}</Text>
        </View>
      </View>

      <View style={shared.card}>
        <View style={shared.row}>
          <Text style={shared.label}>Net Balance</Text>
          <Pill
            label={balance >= 0 ? 'Saved' : 'Overspent'}
            color={balance >= 0 ? COLORS.emerald : COLORS.rose}
            background={balance >= 0 ? COLORS.emeraldSoft : COLORS.roseSoft}
          />
        </View>
        <Text style={{ fontSize: 20, fontWeight: '800', color: balance >= 0 ? COLORS.emerald : COLORS.rose }}>
          {balance >= 0 ? '+' : '-'}{formatPKR(Math.abs(balance))}
        </Text>
      </View>

      <View style={{ flexDirection: 'row', gap: 10 }}>
        <TouchableOpacity
          onPress={() => onAddTransaction('income')}
          style={[shared.primaryButton, { flex: 1, backgroundColor: COLORS.emerald }]}
        >
          <Text style={shared.primaryButtonText}>+ Income</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => onAddTransaction('expense')}
          style={[shared.primaryButton, { flex: 1, backgroundColor: COLORS.rose }]}
        >
          <Text style={shared.primaryButtonText}>+ Expense</Text>
        </TouchableOpacity>
      </View>

      <View style={shared.card}>
        <Text style={[shared.section, { marginBottom: 10 }]}>Accounts &amp; Loans</Text>
        <TouchableOpacity onPress={() => onNavigate('accounts')} style={[shared.row, { paddingVertical: 8 }]}>
          <Text style={{ color: COLORS.text, fontSize: 14 }}>Bank Accounts &amp; Wallets</Text>
          <Text style={{ fontWeight: '700', color: COLORS.text }}>{formatPKR(totalBank)}</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => onNavigate('accounts')} style={[shared.row, { paddingVertical: 8 }]}>
          <Text style={{ color: COLORS.text, fontSize: 14 }}>Cash in Hand</Text>
          <Text style={{ fontWeight: '700', color: COLORS.text }}>{formatPKR(totalCash)}</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => onNavigate('loans')} style={[shared.row, { paddingVertical: 8 }]}>
          <Text style={{ color: COLORS.text, fontSize: 14 }}>Money Lent</Text>
          <Text style={{ fontWeight: '700', color: COLORS.emerald }}>{formatPKR(lent)}</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => onNavigate('loans')} style={[shared.row, { paddingVertical: 8 }]}>
          <Text style={{ color: COLORS.text, fontSize: 14 }}>Money Borrowed</Text>
          <Text style={{ fontWeight: '700', color: COLORS.rose }}>{formatPKR(borrowed)}</Text>
        </TouchableOpacity>
      </View>

      <View style={shared.card}>
        <View style={shared.row}>
          <Text style={shared.section}>Recent Transactions</Text>
          <TouchableOpacity onPress={() => onNavigate('transactions')}>
            <Text style={{ color: COLORS.indigo, fontWeight: '600', fontSize: 13 }}>See all</Text>
          </TouchableOpacity>
        </View>
        {loading ? (
          <Loading />
        ) : monthTx.length === 0 ? (
          <EmptyState text="No transactions for this month yet." />
        ) : (
          monthTx.slice(0, 6).map((tx) => (
            <View
              key={tx.id}
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                paddingVertical: 10,
                borderBottomWidth: 1,
                borderBottomColor: '#f1f5f9',
              }}
            >
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 14, fontWeight: '600', color: COLORS.text }}>{tx.category}</Text>
                <Text style={{ fontSize: 11, color: COLORS.muted }}>{tx.date}</Text>
              </View>
              <Text
                style={{
                  fontSize: 14,
                  fontWeight: '700',
                  color: tx.type === 'income' ? COLORS.emerald : COLORS.rose,
                }}
              >
                {tx.type === 'income' ? '+' : '-'}{formatPKR(tx.amount)}
              </Text>
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );
}
