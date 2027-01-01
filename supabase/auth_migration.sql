-- Run this SQL in your Supabase SQL Editor to enable per-user authentication and data isolation

-- 1. Add user_id column to all tables (defaults to the currently signed-in user)
ALTER TABLE public.transactions
  ADD COLUMN IF NOT EXISTS user_id UUID DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE;

ALTER TABLE public.accounts
  ADD COLUMN IF NOT EXISTS user_id UUID DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE;

ALTER TABLE public.transfers
  ADD COLUMN IF NOT EXISTS user_id UUID DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE;

ALTER TABLE public.loans
  ADD COLUMN IF NOT EXISTS user_id UUID DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE;

-- 2. Replace open MVP policies with strict per-user RLS policies
DROP POLICY IF EXISTS "Allow public read/write for MVP" ON public.transactions;
DROP POLICY IF EXISTS "Users manage own transactions" ON public.transactions;
CREATE POLICY "Users manage own transactions"
  ON public.transactions
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Allow public read/write accounts for MVP" ON public.accounts;
DROP POLICY IF EXISTS "Users manage own accounts" ON public.accounts;
CREATE POLICY "Users manage own accounts"
  ON public.accounts
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Allow public read/write transfers for MVP" ON public.transfers;
DROP POLICY IF EXISTS "Users manage own transfers" ON public.transfers;
CREATE POLICY "Users manage own transfers"
  ON public.transfers
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Allow public read/write loans for MVP" ON public.loans;
DROP POLICY IF EXISTS "Users manage own loans" ON public.loans;
CREATE POLICY "Users manage own loans"
  ON public.loans
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 3. Refresh schema cache
NOTIFY pgrst, 'reload schema';
