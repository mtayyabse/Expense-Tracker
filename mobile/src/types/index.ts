export type TransactionType = 'income' | 'expense';

export interface Transaction {
  id: string;
  title: string;
  amount: number;
  type: TransactionType;
  category: string;
  date: string;
  notes?: string | null;
  created_at?: string;
}

export interface TransactionInput {
  title: string;
  amount: number;
  type: TransactionType;
  category: string;
  date: string;
  notes?: string;
}

export type AccountType = 'bank' | 'cash' | 'wallet';

export interface Account {
  id: string;
  name: string;
  account_type: AccountType;
  balance: number;
  created_at?: string;
}

export interface Transfer {
  id: string;
  from_account_id: string;
  to_account_id: string;
  amount: number;
  date: string;
  notes?: string | null;
  created_at?: string;
}

export type LoanType = 'lent' | 'borrowed';
export type LoanStatus = 'pending' | 'settled';

export interface Loan {
  id: string;
  person_name: string;
  loan_type: LoanType;
  amount: number;
  date: string;
  due_date?: string | null;
  status: LoanStatus;
  notes?: string | null;
  created_at?: string;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}
