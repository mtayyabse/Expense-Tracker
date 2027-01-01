import React, { useEffect, useState } from 'react';
import {SafeAreaView, StatusBar, Text, TouchableOpacity, View} from 'react-native';
import type { Session } from '@supabase/supabase-js';
import { supabase } from './src/lib/supabase';
import { useFinTrackData } from './src/lib/useFinTrackData';
import { COLORS } from './src/lib/theme';
import type { Transaction, TransactionType } from './src/types';
import AuthScreen from './src/screens/AuthScreen';
import DashboardScreen, { TabKey } from './src/screens/DashboardScreen';
import TransactionsScreen from './src/screens/TransactionsScreen';
import AccountsScreen from './src/screens/AccountsScreen';
import LoansScreen from './src/screens/LoansScreen';
import ChatScreen from './src/screens/ChatScreen';
import TransactionFormModal from './src/components/TransactionFormModal';
import { Loading } from './src/components/Ui';

const TABS: { key: TabKey; label: string }[] = [
  { key: 'dashboard', label: 'Home' },
  { key: 'transactions', label: 'Activity' },
  { key: 'accounts', label: 'Accounts' },
  { key: 'loans', label: 'Loans' },
  { key: 'chat', label: 'AI Chat' },
];

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabKey>('dashboard');
  const [formVisible, setFormVisible] = useState(false);
  const [formType, setFormType] = useState<TransactionType>('expense');
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);

  const data = useFinTrackData(session);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: result }) => {
      setSession(result.session);
      setAuthLoading(false);
    });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setAuthLoading(false);
    });
    return () => subscription.unsubscribe();
  }, []);

  function openTransactionForm(type: TransactionType, tx: Transaction | null = null) {
    setEditingTx(tx);
    setFormType(tx?.type ?? type);
    setFormVisible(true);
  }

  if (authLoading) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.bg }}>
        <Loading label="Loading FinTrack AI..." />
      </SafeAreaView>
    );
  }

  if (!session) {
    return <AuthScreen />;
  }

  const displayName =
    (session.user.user_metadata?.full_name as string | undefined) ||
    session.user.email?.split('@')[0] ||
    'Account';

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.bg }}>
      <StatusBar barStyle="dark-content" />
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: 16,
          paddingVertical: 10,
          borderBottomWidth: 1,
          borderBottomColor: COLORS.border,
          backgroundColor: '#fff',
        }}
      >
        <View>
          <Text style={{ fontSize: 16, fontWeight: '800', color: COLORS.text }}>FinTrack AI</Text>
          <Text style={{ fontSize: 11, color: COLORS.muted }}>Synced • {displayName}</Text>
        </View>
        <TouchableOpacity
          onPress={() => supabase.auth.signOut()}
          style={{ paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, backgroundColor: COLORS.roseSoft }}
        >
          <Text style={{ color: COLORS.rose, fontSize: 12, fontWeight: '700' }}>Log Out</Text>
        </TouchableOpacity>
      </View>

      <View style={{ flex: 1 }}>
        {activeTab === 'dashboard' && (
          <DashboardScreen
            transactions={data.transactions}
            accounts={data.accounts}
            loans={data.loans}
            transfers={data.transfers}
            loading={data.loading}
            refreshing={data.refreshing}
            error={data.error}
            onRefresh={() => data.refresh(true)}
            onAddTransaction={(type) => openTransactionForm(type)}
            onNavigate={setActiveTab}
          />
        )}
        {activeTab === 'transactions' && (
          <TransactionsScreen
            transactions={data.transactions}
            loading={data.loading}
            refreshing={data.refreshing}
            error={data.error}
            onRefresh={() => data.refresh(true)}
            onAdd={() => openTransactionForm('expense')}
            onEdit={(tx) => openTransactionForm(tx.type, tx)}
          />
        )}
        {activeTab === 'accounts' && (
          <AccountsScreen
            accounts={data.accounts}
            transfers={data.transfers}
            refreshing={data.refreshing}
            onRefresh={() => data.refresh(true)}
          />
        )}
        {activeTab === 'loans' && (
          <LoansScreen
            loans={data.loans}
            refreshing={data.refreshing}
            onRefresh={() => data.refresh(true)}
          />
        )}
        {activeTab === 'chat' && (
          <ChatScreen onDataChanged={() => data.refresh()} />
        )}
      </View>

      <View
        style={{
          flexDirection: 'row',
          borderTopWidth: 1,
          borderTopColor: COLORS.border,
          backgroundColor: '#fff',
          paddingBottom: 4,
        }}
      >
        {TABS.map((tab) => {
          const active = activeTab === tab.key;
          return (
            <TouchableOpacity
              key={tab.key}
              onPress={() => setActiveTab(tab.key)}
              style={{ flex: 1, alignItems: 'center', paddingVertical: 10 }}
            >
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: active ? '700' : '500',
                  color: active ? COLORS.indigo : COLORS.muted,
                }}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <TransactionFormModal
        visible={formVisible}
        initialData={editingTx}
        defaultType={formType}
        onClose={() => setFormVisible(false)}
        onSaved={() => data.refresh()}
      />
    </SafeAreaView>
  );
}
