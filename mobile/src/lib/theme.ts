import { StyleSheet } from 'react-native';

export const COLORS = {
  bg: '#f8fafc',
  card: '#ffffff',
  border: '#e2e8f0',
  text: '#0f172a',
  muted: '#64748b',
  indigo: '#4f46e5',
  indigoDark: '#4338ca',
  indigoSoft: '#eef2ff',
  emerald: '#059669',
  emeraldSoft: '#ecfdf5',
  rose: '#e11d48',
  roseSoft: '#fff1f2',
  amber: '#d97706',
  amberSoft: '#fffbeb',
};

export const formatPKR = (amount: number) =>
  `PKR ${Math.round(Number(amount || 0)).toLocaleString('en-US')}`;

export const todayISO = () => new Date().toISOString().split('T')[0];

export const shared = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 16, gap: 14 },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
  },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontSize: 18, fontWeight: '700', color: COLORS.text },
  section: { fontSize: 15, fontWeight: '700', color: COLORS.text },
  label: { fontSize: 12, fontWeight: '600', color: COLORS.muted, marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    backgroundColor: '#fff',
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: COLORS.text,
    fontSize: 14,
  },
  error: {
    backgroundColor: COLORS.roseSoft,
    borderWidth: 1,
    borderColor: '#fecdd3',
    borderRadius: 12,
    padding: 10,
    color: COLORS.rose,
    fontSize: 13,
  },
  primaryButton: {
    backgroundColor: COLORS.indigo,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonText: { color: '#fff', fontWeight: '600', fontSize: 14 },
});

export const EXPENSE_CATEGORIES = [
  'Food & Dining',
  'Transportation',
  'Housing & Rent',
  'Utilities',
  'Entertainment',
  'Shopping',
  'Health',
  'Education',
  'Other',
];

export const INCOME_CATEGORIES = ['Salary', 'Freelance', 'Investments', 'Gift', 'Other'];

export const PAKISTANI_BANKS = [
  'HBL (Habib Bank Limited)',
  'Meezan Bank',
  'UBL (United Bank Limited)',
  'MCB Bank',
  'Allied Bank (ABL)',
  'Bank Alfalah',
  'National Bank of Pakistan (NBP)',
  'Bank Al Habib',
  'Faysal Bank',
  'Askari Bank',
  'Other',
];

export const PAKISTANI_WALLETS = ['JazzCash', 'EasyPaisa', 'SadaPay', 'NayaPay', 'UPaisa', 'Other'];
