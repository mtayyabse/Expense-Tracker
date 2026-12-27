-- Run this SQL in your Supabase SQL Editor to create all tables and grant API access

-- 1. Transactions (Income & Expenses)
CREATE TABLE IF NOT EXISTS public.transactions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  amount NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
  type TEXT NOT NULL CHECK (type IN ('income', 'expense')),
  category TEXT NOT NULL,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Accounts (Bank Accounts, Cash, Mobile Wallets)
CREATE TABLE IF NOT EXISTS public.accounts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  account_type TEXT NOT NULL CHECK (account_type IN ('bank', 'cash', 'wallet')),
  balance NUMERIC(12, 2) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Transfers (Between Accounts & Cash)
CREATE TABLE IF NOT EXISTS public.transfers (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  from_account_id UUID NOT NULL REFERENCES public.accounts(id) ON DELETE CASCADE,
  to_account_id UUID NOT NULL REFERENCES public.accounts(id) ON DELETE CASCADE,
  amount NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  CHECK (from_account_id <> to_account_id)
);

-- 4. Loans (Lent & Borrowed Money)
CREATE TABLE IF NOT EXISTS public.loans (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  person_name TEXT NOT NULL,
  loan_type TEXT NOT NULL CHECK (loan_type IN ('lent', 'borrowed')),
  amount NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  due_date DATE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'settled')),
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Grant table permissions to Supabase API roles
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT ALL ON TABLE public.transactions TO anon, authenticated;
GRANT ALL ON TABLE public.accounts TO anon, authenticated;
GRANT ALL ON TABLE public.transfers TO anon, authenticated;
GRANT ALL ON TABLE public.loans TO anon, authenticated;

-- Enable Row Level Security with public access policies for MVP
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow public read/write for MVP" ON public.transactions;
CREATE POLICY "Allow public read/write for MVP"
  ON public.transactions FOR ALL TO anon, authenticated
  USING (true) WITH CHECK (true);

ALTER TABLE public.accounts ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow public read/write accounts for MVP" ON public.accounts;
CREATE POLICY "Allow public read/write accounts for MVP"
  ON public.accounts FOR ALL TO anon, authenticated
  USING (true) WITH CHECK (true);

ALTER TABLE public.transfers ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow public read/write transfers for MVP" ON public.transfers;
CREATE POLICY "Allow public read/write transfers for MVP"
  ON public.transfers FOR ALL TO anon, authenticated
  USING (true) WITH CHECK (true);

ALTER TABLE public.loans ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow public read/write loans for MVP" ON public.loans;
CREATE POLICY "Allow public read/write loans for MVP"
  ON public.loans FOR ALL TO anon, authenticated
  USING (true) WITH CHECK (true);

-- Refresh Supabase PostgREST schema cache
NOTIFY pgrst, 'reload schema';
