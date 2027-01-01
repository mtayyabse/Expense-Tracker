import React, { useState } from 'react';
import {Alert, RefreshControl, ScrollView, Text, TouchableOpacity, View} from 'react-native';
import { apiFetch } from '../lib/api';
import { COLORS, formatPKR, shared } from '../lib/theme';
import type { Transaction } from '../types';
import { EmptyState, ErrorBanner, Loading, Segmented } from '../components/Ui';

interface Props {
  transactions: Transaction[];
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  onRefresh: () => void;
  onAdd: () => void;
  onEdit: (tx: Transaction) => void;
}

export default function TransactionsScreen({
  transactions,
  loading,
  refreshing,
  error,
  onRefresh,
  onAdd,
  onEdit,
}: Props) {
  const [filter, setFilter] = useState<'all' | 'income' | 'expense'>('all');

  const filtered = transactions.filter((t) => (filter === 'all' ? true : t.type === filter));

  async function handleDelete(tx: Transaction) {
    Alert.alert('Delete Transaction', `Delete "${tx.category}" (${formatPKR(tx.amount)})?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await apiFetch(`/api/transactions/${tx.id}`, { method: 'DELETE' });
            onRefresh();
          } catch (err) {
            Alert.alert('Error', err instanceof Error ? err.message : 'Delete failed');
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
      <View style={shared.row}>
        <Text style={shared.title}>Transactions ({filtered.length})</Text>
        <TouchableOpacity onPress={onAdd} style={shared.primaryButton}>
          <Text style={shared.primaryButtonText}>+ Add</Text>
        </TouchableOpacity>
      </View>

      <Segmented
        value={filter}
        onChange={setFilter}
        options={[
          { value: 'all', label: 'All' },
          { value: 'income', label: 'Income' },
          { value: 'expense', label: 'Expense' },
        ]}
      />
      <ErrorBanner message={error} />

      {loading ? (
        <Loading />
      ) : filtered.length === 0 ? (
        <View style={shared.card}>
          <EmptyState text="No transactions found. Tap + Add to record one." />
        </View>
      ) : (
        <View style={shared.card}>
          {filtered.map((tx) => (
            <View
              key={tx.id}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingVertical: 12,
                borderBottomWidth: 1,
                borderBottomColor: '#f1f5f9',
                gap: 10,
              }}
            >
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 14, fontWeight: '600', color: COLORS.text }}>{tx.category}</Text>
                <Text style={{ fontSize: 11, color: COLORS.muted, marginTop: 2 }}>
                  {tx.date}{tx.notes ? ` • ${tx.notes}` : ''}
                </Text>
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
              <View style={{ flexDirection: 'row', gap: 6 }}>
                <TouchableOpacity onPress={() => onEdit(tx)} style={{ paddingHorizontal: 6, paddingVertical: 4 }}>
                  <Text style={{ color: COLORS.indigo, fontWeight: '600', fontSize: 12 }}>Edit</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => handleDelete(tx)} style={{ paddingHorizontal: 6, paddingVertical: 4 }}>
                  <Text style={{ color: COLORS.rose, fontWeight: '600', fontSize: 12 }}>Delete</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}
