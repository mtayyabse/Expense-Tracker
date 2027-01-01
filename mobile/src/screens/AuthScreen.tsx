import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { supabase } from '../lib/supabase';
import { COLORS, shared } from '../lib/theme';
import { ActionButton, ErrorBanner, Field, Segmented } from '../components/Ui';

export default function AuthScreen() {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function handleSubmit() {
    setError(null);
    setMessage(null);

    if (!email.trim() || !password) {
      setError('Please enter both email and password.');
      return;
    }
    if (mode === 'signup') {
      if (!fullName.trim()) {
        setError('Please enter your full name.');
        return;
      }
      if (password.length < 6) {
        setError('Password must be at least 6 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
    }

    setLoading(true);
    try {
      if (mode === 'signin') {
        const { error: err } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (err) throw err;
      } else {
        const { data, error: err } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { data: { full_name: fullName.trim() } },
        });
        if (err) throw err;
        if (!data.session) {
          setMessage('Account created! Please confirm your email, then sign in.');
          setMode('signin');
          setPassword('');
          setConfirmPassword('');
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: COLORS.bg }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 20 }}>
        <View style={[shared.card, { padding: 24 }]}>
          <View
            style={{
              height: 52,
              width: 52,
              borderRadius: 14,
              backgroundColor: COLORS.indigo,
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 14,
            }}
          >
            <Text style={{ color: '#fff', fontSize: 24, fontWeight: '700' }}>₨</Text>
          </View>
          <Text style={{ fontSize: 22, fontWeight: '800', color: COLORS.text }}>
            FinTrack AI
          </Text>
          <Text style={{ fontSize: 13, color: COLORS.muted, marginTop: 4, marginBottom: 20 }}>
            Personal Expense &amp; Budget Tracker — synced with the web app
          </Text>

          <Segmented
            value={mode}
            onChange={(v) => {
              setMode(v);
              setError(null);
              setMessage(null);
            }}
            options={[
              { value: 'signin', label: 'Sign In' },
              { value: 'signup', label: 'Sign Up' },
            ]}
          />

          <View style={{ gap: 12, marginTop: 18 }}>
            <ErrorBanner message={error} />
            {message && (
              <View style={{ backgroundColor: COLORS.emeraldSoft, borderRadius: 12, padding: 10 }}>
                <Text style={{ color: COLORS.emerald, fontSize: 13 }}>{message}</Text>
              </View>
            )}

            {mode === 'signup' && (
              <Field label="Full Name" value={fullName} onChangeText={setFullName} placeholder="Your name" />
            )}
            <Field
              label="Email"
              value={email}
              onChangeText={setEmail}
              placeholder="you@example.com"
              keyboardType="email-address"
            />
            <Field
              label="Password"
              value={password}
              onChangeText={setPassword}
              placeholder="At least 6 characters"
              secureTextEntry
            />
            {mode === 'signup' && (
              <Field
                label="Confirm Password"
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                placeholder="Repeat password"
                secureTextEntry
              />
            )}

            <ActionButton
              label={mode === 'signin' ? 'Sign In' : 'Create Account'}
              onPress={handleSubmit}
              disabled={loading}
            />
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
