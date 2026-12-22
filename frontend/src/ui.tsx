import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';

export const c = { bg: '#090B0E', card: '#171C22', line: '#252D35', ivory: '#F3E8CE', gold: '#D5BD86', muted: '#929BA5', error: '#E58B7B' };

export const Title = ({ children }: { children: React.ReactNode }) => <Text style={s.title}>{children}</Text>;
export const Muted = ({ children }: { children: React.ReactNode }) => <Text style={s.muted}>{children}</Text>;
export const ErrorText = ({ children }: { children?: string }) => children ? <Text accessibilityRole="alert" style={s.error}>{children}</Text> : null;
export const Card = ({ children }: { children: React.ReactNode }) => <View style={s.card}>{children}</View>;
export const Field = ({ label, ...props }: TextInputProps & { label: string }) => (
  <View style={{ marginBottom: 12 }}>
    <Text style={s.muted}>{label}</Text>
    <TextInput accessibilityLabel={label} placeholderTextColor={c.muted} autoCapitalize="none" style={s.input} {...props} />
  </View>
);
export const Button = ({ label, onPress, busy, ghost, selected }: { label: string; onPress: () => void; busy?: boolean; ghost?: boolean; selected?: boolean }) => (
  <Pressable accessibilityRole="button" accessibilityState={{ selected, busy }} disabled={busy} onPress={onPress}
    style={[s.button, ghost && s.ghost, selected && { borderColor: c.gold }]}>
    {busy ? <ActivityIndicator color={c.gold} /> : <Text style={[s.buttonText, ghost && { color: c.gold }]}>{label}</Text>}
  </Pressable>
);

/** Chargement avec états d'attente et d'erreur. */
export function useLoad<T>(load: () => Promise<T>) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState(true);
  const reload = useCallback(async () => {
    setLoading(true); setError(undefined);
    try { setData(await load()); } catch (e) { setError((e as Error).message); }
    setLoading(false);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { reload(); }, [reload]);
  return { data, error, loading, reload };
}

const s = StyleSheet.create({
  title: { color: c.ivory, fontSize: 24, fontWeight: '700', marginBottom: 14 },
  muted: { color: c.muted, fontSize: 13, lineHeight: 20 },
  error: { color: c.error, marginVertical: 8 },
  card: { backgroundColor: c.card, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: c.line, marginBottom: 10 },
  input: { color: c.ivory, backgroundColor: c.card, borderWidth: 1, borderColor: c.line, borderRadius: 12, padding: 14, marginTop: 4 },
  button: { backgroundColor: c.gold, borderRadius: 12, padding: 14, alignItems: 'center', marginTop: 8, borderWidth: 1, borderColor: c.gold },
  ghost: { backgroundColor: 'transparent', borderColor: c.line },
  buttonText: { color: c.bg, fontWeight: '700' },
});
