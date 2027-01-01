import { supabase } from './supabase';

export type SyncTable = 'transactions' | 'accounts' | 'loans' | 'transfers';

/** Subscribe to Supabase Realtime changes for the signed-in user. */
export function subscribeToUserData(userId: string, onChange: (table: SyncTable) => void) {
  const channel = supabase
    .channel(`fintrack-sync-${userId}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'transactions', filter: `user_id=eq.${userId}` },
      () => onChange('transactions')
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'accounts', filter: `user_id=eq.${userId}` },
      () => onChange('accounts')
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'loans', filter: `user_id=eq.${userId}` },
      () => onChange('loans')
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'transfers', filter: `user_id=eq.${userId}` },
      () => onChange('transfers')
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}
