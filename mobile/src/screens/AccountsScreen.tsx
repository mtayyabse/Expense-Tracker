import React, { useState } from 'react';
import {Alert, RefreshControl, ScrollView, Text, TouchableOpacity, View} from 'react-native';
import { apiFetch } from '../lib/api';
import {
  COLORS,
  formatPKR,
  PAKISTANI_BANKS,
  PAKISTANI_WALLETS,
  shared,
  todayISO,
} from '../lib/theme';
import type { Account, AccountType, Transfer } from '../types';
import { ActionButton, EmptyState, ErrorBanner, Field, Pill, Segmented } from '../components/Ui';

function AccountPicker({
  label,
  accounts,
  selectedId,
  onSelect,
}: {
  label: string;
  accounts: Account[];
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  return (
    <View>
      <Text style={shared.label}>{label}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {accounts.map((acc) => {
          const active = acc.id === selectedId;
          return (
            <TouchableOpacity
              key={acc.id}
              onPress={() => onSelect(acc.id)}
              style={{
                paddingHorizontal: 10,
                paddingVertical: 8,
                borderRadius: 10,
                marginRight: 8,
                backgroundColor: active ? COLORS.indigo : '#fff',
                borderWidth: 1,
                borderColor: active ? COLORS.indigo : COLORS.border,
              }}
            >
              <Text style={{ fontSize: 12, color: active ? '#fff' : COLORS.text }}>
                {acc.name} ({formatPKR(acc.balance)})
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
}

interface Props {
  accounts: Account[];
  transfers: Transfer[];
  refreshing: boolean;
  onRefresh: () => void;
}

export default function AccountsScreen({ accounts, transfers, refreshing, onRefresh }: Props) {
  const [type, setType] = useState<AccountType>('bank');
  const [selectedBank, setSelectedBank] = useState(PAKISTANI_BANKS[0]);
  const [selectedWallet, setSelectedWallet] = useState(PAKISTANI_WALLETS[0]);
  const [name, setName] = useState('');
  const [balance, setBalance] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [fromId, setFromId] = useState('');
  const [toId, setToId] = useState('');
  const resolvedFrom = fromId || accounts[0]?.id || '';
  const resolvedTo = toId || accounts.find((a) => a.id !== resolvedFrom)?.id || '';
  const [transferAmount, setTransferAmount] = useState('');
  const [transferDate, setTransferDate] = useState(todayISO());
  const [transferring, setTransferring] = useState(false);

  const total = accounts.reduce((s, a) => s + Number(a.balance), 0);
  const nameOf = (id: string) => accounts.find((a) => a.id === id)?.name ?? 'Unknown';

  async function handleAddAccount() {
    setError(null);
    const resolvedName =
      type === 'bank'
        ? selectedBank === 'Other'
          ? name.trim()
          : selectedBank
        : type === 'wallet'
        ? selectedWallet === 'Other'
          ? name.trim()
          : selectedWallet
        : name.trim() || 'Cash in Hand';

    if (!resolvedName) {
      setError('Please enter an account name.');
      return;
    }
    setSaving(true);
    try {
      await apiFetch('/api/accounts', {
        method: 'POST',
        body: JSON.stringify({ name: resolvedName, account_type: type, balance: Number(balance || 0) }),
      });
      setName('');
      setBalance('');
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add account');
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteAccount(acc: Account) {
    Alert.alert('Delete Account', `Delete "${acc.name}" and its transfer history?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await apiFetch(`/api/accounts/${acc.id}`, { method: 'DELETE' });
            onRefresh();
          } catch (err) {
            setError(err instanceof Error ? err.message : 'Delete failed');
          }
        },
      },
    ]);
  }

  async function handleTransfer() {
    setError(null);
    const from = resolvedFrom;
    const to = resolvedTo;
    const amt = Number(transferAmount);
    if (!from || !to || from === to) {
      setError('Select two different accounts.');
      return;
    }
    if (!Number.isFinite(amt) || amt <= 0) {
      setError('Enter a positive transfer amount.');
      return;
    }
    setTransferring(true);
    try {
      await apiFetch('/api/transfers', {
        method: 'POST',
        body: JSON.stringify({ from_account_id: from, to_account_id: to, amount: amt, date: transferDate }),
      });
      setTransferAmount('');
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Transfer failed');
    } finally {
      setTransferring(false);
    }
  }

  return (
    <ScrollView
      style={shared.screen}
      contentContainerStyle={shared.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.indigo} />}
    >
      <Text style={shared.title}>Accounts &amp; Cash</Text>
      <ErrorBanner message={error} />

      <View style={shared.card}>
        <View style={shared.row}>
          <Text style={shared.section}>Total Balance</Text>
          <Text style={{ fontSize: 18, fontWeight: '800', color: COLORS.indigo }}>{formatPKR(total)}</Text>
        </View>
        {accounts.length === 0 ? (
          <EmptyState text="No accounts yet. Add one below." />
        ) : (
          accounts.map((acc) => (
            <View
              key={acc.id}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingVertical: 11,
                borderBottomWidth: 1,
                borderBottomColor: '#f1f5f9',
              }}
            >
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 14, fontWeight: '600', color: COLORS.text }}>{acc.name}</Text>
                <Pill label={acc.account_type} color={COLORS.indigo} background={COLORS.indigoSoft} />
              </View>
              <Text style={{ fontSize: 14, fontWeight: '700', color: COLORS.text }}>{formatPKR(acc.balance)}</Text>
              <TouchableOpacity onPress={() => handleDeleteAccount(acc)} style={{ marginLeft: 10 }}>
                <Text style={{ color: COLORS.rose, fontSize: 12, fontWeight: '600' }}>Delete</Text>
              </TouchableOpacity>
            </View>
          ))
        )}
      </View>

      <View style={shared.card}>
        <Text style={[shared.section, { marginBottom: 12 }]}>Add Account</Text>
        <View style={{ gap: 12 }}>
          <Segmented<AccountType>
            value={type}
            onChange={setType}
            options={[
              { value: 'bank', label: 'Bank' },
              { value: 'cash', label: 'Cash' },
              { value: 'wallet', label: 'Wallet' },
            ]}
          />
          {type === 'bank' ? (
            <View>
              <Text style={shared.label}>Bank</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {PAKISTANI_BANKS.map((b) => (
                  <TouchableOpacity
                    key={b}
                    onPress={() => setSelectedBank(b)}
                    style={{
                      paddingHorizontal: 10,
                      paddingVertical: 7,
                      borderRadius: 999,
                      marginRight: 8,
                      backgroundColor: selectedBank === b ? COLORS.indigo : '#fff',
                      borderWidth: 1,
                      borderColor: selectedBank === b ? COLORS.indigo : COLORS.border,
                    }}
                  >
                    <Text style={{ fontSize: 12, color: selectedBank === b ? '#fff' : COLORS.text }}>{b}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          ) : type === 'wallet' ? (
            <View>
              <Text style={shared.label}>Wallet</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {PAKISTANI_WALLETS.map((w) => (
                  <TouchableOpacity
                    key={w}
                    onPress={() => setSelectedWallet(w)}
                    style={{
                      paddingHorizontal: 10,
                      paddingVertical: 7,
                      borderRadius: 999,
                      marginRight: 8,
                      backgroundColor: selectedWallet === w ? COLORS.indigo : '#fff',
                      borderWidth: 1,
                      borderColor: selectedWallet === w ? COLORS.indigo : COLORS.border,
                    }}
                  >
                    <Text style={{ fontSize: 12, color: selectedWallet === w ? '#fff' : COLORS.text }}>{w}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          ) : null}
          {((type === 'bank' && selectedBank === 'Other') ||
            (type === 'wallet' && selectedWallet === 'Other') ||
            type === 'cash') && (
            <Field
              label={type === 'cash' ? 'Cash Label (optional)' : 'Custom Name'}
              value={name}
              onChangeText={setName}
              placeholder={type === 'cash' ? 'Cash in Hand' : 'Enter name'}
            />
          )}
          <Field
            label="Current Balance (PKR)"
            value={balance}
            onChangeText={setBalance}
            placeholder="0.00"
            keyboardType="decimal-pad"
          />
          <ActionButton label={saving ? 'Adding...' : 'Add Account'} onPress={handleAddAccount} disabled={saving} />
        </View>
      </View>

      <View style={shared.card}>
        <Text style={[shared.section, { marginBottom: 12 }]}>Transfer Money</Text>
        {accounts.length < 2 ? (
          <EmptyState text="Add at least 2 accounts to transfer between them." />
        ) : (
          <View style={{ gap: 12 }}>
            <AccountPicker
              label="From"
              accounts={accounts}
              selectedId={resolvedFrom}
              onSelect={setFromId}
            />
            <AccountPicker
              label="To"
              accounts={accounts}
              selectedId={resolvedTo}
              onSelect={setToId}
            />
            <Field
              label="Amount (PKR)"
              value={transferAmount}
              onChangeText={setTransferAmount}
              placeholder="0.00"
              keyboardType="decimal-pad"
            />
            <Field label="Date (YYYY-MM-DD)" value={transferDate} onChangeText={setTransferDate} />
            <ActionButton
              label={transferring ? 'Transferring...' : 'Transfer Money'}
              onPress={handleTransfer}
              disabled={transferring}
            />
          </View>
        )}
      </View>

      <View style={shared.card}>
        <Text style={[shared.section, { marginBottom: 8 }]}>Transfer History ({transfers.length})</Text>
        {transfers.length === 0 ? (
          <EmptyState text="No transfers recorded yet." />
        ) : (
          transfers.slice(0, 10).map((tr) => (
            <View key={tr.id} style={{ paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' }}>
              <View style={shared.row}>
                <Text style={{ fontSize: 13, color: COLORS.text }}>
                  {nameOf(tr.from_account_id)} → {nameOf(tr.to_account_id)}
                </Text>
                <Text style={{ fontSize: 13, fontWeight: '700', color: COLORS.indigo }}>{formatPKR(tr.amount)}</Text>
              </View>
              <Text style={{ fontSize: 11, color: COLORS.muted }}>{tr.date}</Text>
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );
}
