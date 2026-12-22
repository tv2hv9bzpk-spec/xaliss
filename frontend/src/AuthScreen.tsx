import React, { useState } from 'react';
import { View } from 'react-native';
import { supabase } from './api';
import { Button, ErrorText, Field, Muted, Title } from './ui';

export default function AuthScreen() {
  const [mode, setMode] = useState<'login' | 'signup' | 'reset'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [info, setInfo] = useState<string>();

  async function submit() {
    setBusy(true); setError(undefined); setInfo(undefined);
    const mail = email.trim();
    const { error } =
      mode === 'login' ? await supabase.auth.signInWithPassword({ email: mail, password })
      : mode === 'signup' ? await supabase.auth.signUp({ email: mail, password, options: { data: { full_name: name.trim() } } })
      : await supabase.auth.resetPasswordForEmail(mail);
    setBusy(false);
    if (error) return setError(error.message);
    if (mode === 'signup') setInfo('Compte créé. Vérifiez votre e-mail pour le confirmer.');
    if (mode === 'reset') setInfo('Si un compte existe, un e-mail de réinitialisation a été envoyé.');
  }

  return (
    <View>
      <Title>{mode === 'login' ? 'Connexion' : mode === 'signup' ? 'Créer un compte' : 'Mot de passe oublié'}</Title>
      {mode === 'signup' && <Field label="Nom complet" value={name} onChangeText={setName} autoCapitalize="words" />}
      <Field label="E-mail" value={email} onChangeText={setEmail} keyboardType="email-address" />
      {mode !== 'reset' && <Field label="Mot de passe" value={password} onChangeText={setPassword} secureTextEntry />}
      <ErrorText>{error}</ErrorText>
      {info && <Muted>{info}</Muted>}
      <Button label="Continuer" busy={busy} onPress={submit} />
      {mode !== 'login' && <Button ghost label="J'ai déjà un compte" onPress={() => setMode('login')} />}
      {mode === 'login' && <>
        <Button ghost label="Créer un compte" onPress={() => setMode('signup')} />
        <Button ghost label="Mot de passe oublié" onPress={() => setMode('reset')} />
      </>}
    </View>
  );
}
