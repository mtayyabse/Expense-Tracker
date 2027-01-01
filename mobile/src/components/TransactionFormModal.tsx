import React, { useEffect, useState } from 'react';
import {Modal, ScrollView, Text, TouchableOpacity, View} from 'react-native';
import { apiFetch } from '../lib/api';
import { COLORS, EXPENSE_CATEGORIES, INCOME_CATEGORIES, shared, todayISO } from '../lib/theme';
import type { Transaction, TransactionInput, TransactionType } from '../types';
import { ActionButton, ErrorBanner, Field, Segmented } from './Ui';

interface Props {
  visible: boolean;
  initialData?: Transaction | null;
  defaultType: TransactionType;
  onClose: () => void;
  onSaved: () => void;
}

export default function TransactionFormModal({
  visible,
  initialData,
  defaultType,
  onClose,
  onSaved,
}: Props) {
  const [type, setType] = useState<TransactionType>(defaultType);
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(todayISO());
  const [category, setCategory] = useState(EXPENSE_CATEGORIES[0]);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) return;
    setType(initialData?.type ?? defaultType);
    setAmount(initialData ? String(initialData.amount) : '');
    setDate(initialData?.date ?? todayISO());
    setCategory(initialData?.category ?? (defaultType === 'income' ? INCOME_CATEGORIES[0] : EXPENSE_CATEGORIES[0]));
    setNotes(initialData?.notes ?? '');
    setError(null);
  }, [visible, initialData, defaultType]);

  const categories = type === 'expense' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;

  async function handleSave() {
    setError(null);
    const parsed = Number(amount);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setError('Please enter a valid positive amount.');
      return;
    }
    setSaving(true);
    try {
      const payload: TransactionInput = {
        title: category,
        amount: parsed,
        type,
        category,
        date,
        notes: notes.trim() || undefined,
      };
      await apiFetch(initialData ? `/api/transactions/${initialData.id}` : '/api/transactions', {
        method: initialData ? 'PUT' : 'POST',
        body: JSON.stringify(payload),
      });
      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save transaction');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: 'rgba(15,23,42,0.55)', justifyContent: 'flex-end' }}>
        <View style={{ backgroundColor: COLORS.bg, borderTopLeftRadius: 20, borderTopRightRadius: 20, maxHeight: '90%' }}>
          <View style={[shared.row, { padding: 16, borderBottomWidth: 1, borderBottomColor: COLORS.border }]}>
            <Text style={shared.section}>{initialData ? 'Edit Transaction' : 'Add Transaction'}</Text>
            <TouchableOpacity onPress={onClose}>
              <Text style={{ fontSize: 20, color: COLORS.muted }}>✕</Text>
            </TouchableOpacity>
          </View>
          <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }}>
            <ErrorBanner message={error} />
            <Segmented
              value={type}
              onChange={(v) => {
                setType(v);
                setCategory(v === 'income' ? INCOME_CATEGORIES[0] : EXPENSE_CATEGORIES[0]);
              }}
              options={[
                { value: 'expense', label: 'Expense' },
                { value: 'income', label: 'Income' },
              ]}
              activeColor={type === 'expense' ? COLORS.rose : COLORS.emerald}
            />
            <Field
              label="Amount (PKR)"
              value={amount}
              onChangeText={setAmount}
              placeholder="0.00"
              keyboardType="decimal-pad"
            />
            <Field label="Date (YYYY-MM-DD)" value={date} onChangeText={setDate} placeholder={todayISO()} />
            <Text style={shared.label}>Category</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: -6 }}>
              {categories.map((cat) => (
                <TouchableOpacity
                  key={cat}
                  onPress={() => setCategory(cat)}
                  style={{
                    paddingHorizontal: 12,
                    paddingVertical: 8,
                    borderRadius: 999,
                    marginRight: 8,
                    backgroundColor: category === cat ? COLORS.indigo : '#fff',
                    borderWidth: 1,
                    borderColor: category === cat ? COLORS.indigo : COLORS.border,
                  }}
                >
                  <Text style={{ fontSize: 12, color: category === cat ? '#fff' : COLORS.text }}>
                    {cat}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <Field label="Notes (optional)" value={notes} onChangeText={setNotes} placeholder="Add details" multiline />
            <ActionButton label={saving ? 'Saving...' : initialData ? 'Update' : 'Save Transaction'} onPress={handleSave} disabled={saving} />
            <TouchableOpacity onPress={onClose} style={{ padding: 10, alignItems: 'center' }}>
              <Text style={{ color: COLORS.muted, fontWeight: '600' }}>Cancel</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
