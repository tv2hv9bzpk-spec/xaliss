import React, { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import type { Session } from '@supabase/supabase-js';
import { supabase } from './src/api';
import AuthScreen from './src/AuthScreen';
import { Activity, Home, Profile, Transfer } from './src/screens';
import { c } from './src/ui';

const tabs = ['Accueil', 'Transfert', 'Activité', 'Profil'] as const;

export default function App() {
  const [tab, setTab] = useState<(typeof tabs)[number]>('Accueil');
  const [session, setSession] = useState<Session | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((event, s) => {
      if (event === 'SIGNED_OUT') setTab('Accueil');
      setSession(s);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  return (
    <SafeAreaProvider>
    <SafeAreaView style={s.safe}>
      <StatusBar style="light" />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={s.header}>
          <Text style={s.brand}>XALISS</Text>
          <Text style={s.sub}>VOTRE ARGENT, EN MOUVEMENT</Text>
        </View>
        <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
          {!session ? <AuthScreen />
            : tab === 'Accueil' ? <Home />
            : tab === 'Transfert' ? <Transfer />
            : tab === 'Activité' ? <Activity />
            : <Profile email={session.user.email} />}
        </ScrollView>
        {session && <View style={s.nav}>
          {tabs.map(t => <Pressable accessibilityRole="tab" key={t} style={s.navItem} onPress={() => setTab(t)}>
            <Text style={[s.navText, tab === t && { color: c.gold }]}>{t}</Text>
          </Pressable>)}
        </View>}
      </KeyboardAvoidingView>
    </SafeAreaView>
    </SafeAreaProvider>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: c.bg },
  header: { padding: 22 },
  brand: { color: c.ivory, fontSize: 25, fontWeight: '800', letterSpacing: 4 },
  sub: { color: c.muted, fontSize: 9, letterSpacing: 1.6, marginTop: 5 },
  content: { paddingHorizontal: 22, paddingBottom: 40 },
  nav: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: c.line, paddingVertical: 18 },
  navItem: { flex: 1, alignItems: 'center' },
  navText: { color: c.muted, fontSize: 11, fontWeight: '600' },
});
