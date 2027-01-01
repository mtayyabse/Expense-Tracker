import React from 'react';
import { ActivityIndicator, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { COLORS, shared } from '../lib/theme';

export function ErrorBanner({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <View style={shared.error}>
      <Text style={{ color: COLORS.rose, fontSize: 13 }}>{message}</Text>
    </View>
  );
}

export function Loading({ label = 'Loading...' }: { label?: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 24, gap: 10 }}>
      <ActivityIndicator color={COLORS.indigo} />
      <Text style={{ color: COLORS.muted, fontSize: 14 }}>{label}</Text>
    </View>
  );
}

export function EmptyState({ text }: { text: string }) {
  return (
    <Text style={{ color: COLORS.muted, fontSize: 13, textAlign: 'center', paddingVertical: 18 }}>
      {text}
    </Text>
  );
}

export function Field({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType,
  secureTextEntry,
  multiline,
}: {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
  keyboardType?: 'default' | 'numeric' | 'decimal-pad' | 'email-address';
  secureTextEntry?: boolean;
  multiline?: boolean;
}) {
  return (
    <View>
      <Text style={shared.label}>{label}</Text>
      <TextInput
        style={[
          shared.input,
          multiline ? { minHeight: 64, textAlignVertical: 'top' } : null,
        ]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#94a3b8"
        keyboardType={keyboardType}
        secureTextEntry={secureTextEntry}
        multiline={multiline}
        autoCapitalize={secureTextEntry || keyboardType === 'email-address' ? 'none' : 'sentences'}
      />
    </View>
  );
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  activeColor = COLORS.indigo,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  activeColor?: string;
}) {
  return (
    <View style={{ flexDirection: 'row', backgroundColor: '#f1f5f9', borderRadius: 12, padding: 4, gap: 4 }}>
      {options.map((opt) => {
        const active = value === opt.value;
        return (
          <TouchableOpacity
            key={opt.value}
            onPress={() => onChange(opt.value)}
            style={{
              flex: 1,
              paddingVertical: 9,
              borderRadius: 9,
              backgroundColor: active ? '#fff' : 'transparent',
              alignItems: 'center',
            }}
          >
            <Text
              style={{
                fontSize: 13,
                fontWeight: '600',
                color: active ? activeColor : COLORS.muted,
              }}
            >
              {opt.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

export function Pill({
  label,
  color,
  background,
}: {
  label: string;
  color: string;
  background: string;
}) {
  return (
    <View style={{ backgroundColor: background, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3 }}>
      <Text style={{ color, fontSize: 11, fontWeight: '600' }}>{label}</Text>
    </View>
  );
}

export function ActionButton({
  label,
  onPress,
  color = COLORS.indigo,
  disabled,
}: {
  label: string;
  onPress: () => void;
  color?: string;
  disabled?: boolean;
}) {
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled}
      style={[
        shared.primaryButton,
        { backgroundColor: color, opacity: disabled ? 0.5 : 1 },
      ]}
    >
      <Text style={shared.primaryButtonText}>{label}</Text>
    </TouchableOpacity>
  );
}
