import React, { useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  type ScrollViewInstance,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { apiFetch } from '../lib/api';
import { COLORS, shared } from '../lib/theme';
import type { ChatMessage } from '../types';
import { ErrorBanner } from '../components/Ui';

const QUICK_PROMPTS = [
  'Spent 1500 on food today',
  'Add salary 80000',
  'Where am I spending the most?',
];

export default function ChatScreen({ onDataChanged }: { onDataChanged: () => void }) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      content:
        "Hi! I'm FinBuddy. Ask me about your finances or tell me to record entries like \"Spent 2500 on food today\" or \"Lent 5000 to Ali\".",
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<ScrollViewInstance>(null);

  async function send(text: string) {
    const trimmed = text.trim();
    if (!trimmed || loading) return;
    setError(null);
    const next = [...messages, { role: 'user' as const, content: trimmed }];
    setMessages(next);
    setInput('');
    setLoading(true);

    try {
      const data = await apiFetch<{ reply: string; didMutate?: boolean }>('/api/chat', {
        method: 'POST',
        body: JSON.stringify({ messages: next.slice(-10) }),
      });
      setMessages((prev) => [...prev, { role: 'assistant', content: data.reply }]);
      if (data.didMutate) onDataChanged();
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to get AI response');
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={shared.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={{ padding: 16, paddingBottom: 0 }}>
        <Text style={shared.title}>FinBuddy AI</Text>
        <Text style={{ fontSize: 12, color: COLORS.muted, marginTop: 2 }}>
          Context-aware assistant powered by OpenRouter
        </Text>
      </View>

      <ScrollView ref={scrollRef} style={{ flex: 1, padding: 16 }} contentContainerStyle={{ gap: 12 }}>
        <ErrorBanner message={error} />
        {messages.map((msg, idx) => (
          <View
            key={idx}
            style={{
              alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
              maxWidth: '85%',
              backgroundColor: msg.role === 'user' ? COLORS.indigo : '#fff',
              borderRadius: 16,
              borderWidth: msg.role === 'user' ? 0 : 1,
              borderColor: COLORS.border,
              padding: 12,
            }}
          >
            <Text style={{ fontSize: 14, color: msg.role === 'user' ? '#fff' : COLORS.text, lineHeight: 20 }}>
              {msg.content}
            </Text>
          </View>
        ))}
        {loading && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <ActivityIndicator size="small" color={COLORS.indigo} />
            <Text style={{ color: COLORS.muted, fontSize: 13 }}>Analyzing your finances...</Text>
          </View>
        )}
      </ScrollView>

      <View style={{ borderTopWidth: 1, borderTopColor: COLORS.border, backgroundColor: '#fff', padding: 12 }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
          {QUICK_PROMPTS.map((p) => (
            <TouchableOpacity
              key={p}
              onPress={() => send(p)}
              disabled={loading}
              style={{
                paddingHorizontal: 12,
                paddingVertical: 7,
                borderRadius: 999,
                backgroundColor: '#f1f5f9',
                marginRight: 8,
              }}
            >
              <Text style={{ fontSize: 12, color: COLORS.text }}>{p}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <TextInput
            style={[shared.input, { flex: 1 }]}
            value={input}
            onChangeText={setInput}
            placeholder="Ask FinBuddy..."
            placeholderTextColor="#94a3b8"
            onSubmitEditing={() => send(input)}
          />
          <TouchableOpacity
            onPress={() => send(input)}
            disabled={loading || !input.trim()}
            style={[shared.primaryButton, { opacity: loading || !input.trim() ? 0.5 : 1 }]}
          >
            <Text style={shared.primaryButtonText}>Send</Text>
          </TouchableOpacity>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}
