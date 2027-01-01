import React, { useState } from 'react';
import {Alert, RefreshControl, ScrollView, Text, TouchableOpacity, View} from 'react-native';
import { apiFetch } from '../lib/api';
import { COLORS, formatPKR, shared, todayISO } from '../lib/theme';
import type { Loan, LoanType } from '../types';
import { ActionButton, EmptyState, ErrorBanner, Field, Pill, Segmented } from '../components/Ui';

interface Props {
  loans: Loan[];
  refreshing: boolean;
  onRefresh: () => void;
}

export default function LoansScreen({ loans, refreshing, onRefresh }: Props) {
  const [personName, setPersonName] = useState('');
  const [loanType, setLoanType] = useState<LoanType>('lent');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(todayISO());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const lent = loans
    .filter((l) => l.loan_type === 'lent' && l.status === 'pending')
    .reduce((s, l) => s + Number(l.amount), 0);
  const borrowed = loans
    .filter((l) => l.loan_type === 'borrowed' && l.status === 'pending')
    .reduce((s, l) => s + Number(l.amount), 0);

  async function handleAdd() {
    setError(null);
    const amt = Number(amount);
    if (!personName.trim()) {
      setError('Enter a person name.');
      return;
    }
    if (!Number.isFinite(amt) || amt <= 0) {
      setError('Enter a valid positive amount.');
      return;
    }
    setSaving(true);
    try {
      await apiFetch('/api/loans', {
        method: 'POST',
        body: JSON.stringify({ person_name: personName.trim(), loan_type: loanType, amount: amt, date }),
      });
      setPersonName('');
      setAmount('');
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save loan');
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleStatus(loan: Loan) {
    try {
      await apiFetch(`/api/loans/${loan.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: loan.status === 'pending' ? 'settled' : 'pending' }),
      });
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Update failed');
    }
  }

  async function handleDelete(loan: Loan) {
    Alert.alert('Delete Loan', `Delete record for ${loan.person_name}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await apiFetch(`/api/loans/${loan.id}`, { method: 'DELETE' });
            onRefresh();
          } catch (err) {
            setError(err instanceof Error ? err.message : 'Delete failed');
          }
        },
      },
    ]);
  }

  return (
    <ScrollView
      style={shared.screen}
      contentContainerStyle={shared.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.indigo} />}
    >
      <Text style={shared.title}>Lent &amp; Borrowed</Text>
      <ErrorBanner message={error} />

      <View style={{ flexDirection: 'row', gap: 12 }}>
        <View style={[shared.card, { flex: 1 }]}>
          <Text style={shared.label}>Lent (Receivable)</Text>
          <Text style={{ fontSize: 16, fontWeight: '800', color: COLORS.emerald }}>{formatPKR(lent)}</Text>
        </View>
        <View style={[shared.card, { flex: 1 }]}>
          <Text style={shared.label}>Borrowed (Payable)</Text>
          <Text style={{ fontSize: 16, fontWeight: '800', color: COLORS.rose }}>{formatPKR(borrowed)}</Text>
        </View>
      </View>

      <View style={shared.card}>
        <Text style={[shared.section, { marginBottom: 12 }]}>Record Money</Text>
        <View style={{ gap: 12 }}>
          <Segmented<LoanType>
            value={loanType}
            onChange={setLoanType}
            options={[
              { value: 'lent', label: 'I Lent' },
              { value: 'borrowed', label: 'I Borrowed' },
            ]}
            activeColor={loanType === 'lent' ? COLORS.emerald : COLORS.rose}
          />
          <Field label="Person Name" value={personName} onChangeText={setPersonName} placeholder="e.g., Ali" />
          <Field
            label="Amount (PKR)"
            value={amount}
            onChangeText={setAmount}
            placeholder="0"
            keyboardType="decimal-pad"
          />
          <Field label="Date (YYYY-MM-DD)" value={date} onChangeText={setDate} />
          <ActionButton label={saving ? 'Saving...' : 'Save Record'} onPress={handleAdd} disabled={saving} />
        </View>
      </View>

      <View style={shared.card}>
        <Text style={[shared.section, { marginBottom: 8 }]}>All Records ({loans.length})</Text>
        {loans.length === 0 ? (
          <EmptyState text="No loan records yet." />
        ) : (
          loans.map((loan) => (
            <View
              key={loan.id}
              style={{ paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' }}
            >
              <View style={shared.row}>
                <Text style={{ fontSize: 14, fontWeight: '700', color: COLORS.text }}>{loan.person_name}</Text>
                <Text
                  style={{
                    fontSize: 14,
                    fontWeight: '700',
                    color: loan.status === 'settled'
                      ? COLORS.muted
                      : loan.loan_type === 'lent'
                      ? COLORS.emerald
                      : COLORS.rose,
                  }}
                >
                  {formatPKR(loan.amount)}
                </Text>
              </View>
              <View style={[shared.row, { marginTop: 6 }]}>
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  <Pill
                    label={loan.loan_type}
                    color={loan.loan_type === 'lent' ? COLORS.emerald : COLORS.rose}
                    background={loan.loan_type === 'lent' ? COLORS.emeraldSoft : COLORS.roseSoft}
                  />
                  <Pill
                    label={loan.status}
                    color={loan.status === 'settled' ? COLORS.muted : COLORS.amber}
                    background={loan.status === 'settled' ? '#f1f5f9' : COLORS.amberSoft}
                  />
                </View>
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <TouchableOpacity onPress={() => handleToggleStatus(loan)}>
                    <Text style={{ fontSize: 12, fontWeight: '600', color: COLORS.indigo }}>
                      {loan.status === 'pending' ? 'Settle' : 'Reopen'}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => handleDelete(loan)}>
                    <Text style={{ fontSize: 12, fontWeight: '600', color: COLORS.rose }}>Delete</Text>
                  </TouchableOpacity>
                </View>
              </View>
              <Text style={{ fontSize: 11, color: COLORS.muted, marginTop: 4 }}>{loan.date}</Text>
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );
}
