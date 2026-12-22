import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { api, Beneficiary, Corridor, METHODS, PayoutMethod, Quote, supabase, Transaction, Wallet } from './api';
import { Button, c, Card, ErrorText, Field, Muted, Title, useLoad } from './ui';

const balanceOf = (w: Wallet) => (Array.isArray(w.wallet_balances) ? w.wallet_balances[0] : w.wallet_balances)?.balance ?? 0;
const big = { color: c.ivory, fontSize: 24, fontWeight: '700' as const };

export function Home() {
  const { data, error, loading, reload } = useLoad(() => api<{ wallets: Wallet[] }>('/wallet/me'));
  return <View>
    <Title>Vos soldes</Title>
    <Muted>Mode simulation : aucun argent réel.</Muted>
    <ErrorText>{error}</ErrorText>
    {data?.wallets.map(w => <Card key={w.id}><Muted>{w.currency_code}</Muted><Text style={big}>{balanceOf(w)}</Text></Card>)}
    <Button ghost label="Actualiser" busy={loading} onPress={reload} />
  </View>;
}

export function Activity() {
  const { data, error, loading, reload } = useLoad(() => api<Transaction[]>('/wallet/transactions'));
  return <View>
    <Title>Activité</Title>
    <ErrorText>{error}</ErrorText>
    {data?.length === 0 && <Muted>Aucune transaction.</Muted>}
    {data?.map(t => <Card key={t.id}>
      <Text style={big}>{t.amount} {t.currency_code}</Text>
      <Muted>{t.type} · {t.status}{t.is_simulated ? ' · simulé' : ''} · frais {t.fee_amount}</Muted>
      <Muted>{t.reference} · {new Date(t.created_at).toLocaleString('fr-FR')}</Muted>
    </Card>)}
    <Button ghost label="Actualiser" busy={loading} onPress={reload} />
  </View>;
}

export function Transfer() {
  const bens = useLoad(() => api<Beneficiary[]>('/wallet/beneficiaries'));
  const cors = useLoad(() => api<Corridor[]>('/wallet/corridors'));
  const [ben, setBen] = useState<Beneficiary>();
  const [corridor, setCorridor] = useState<Corridor>();
  const [amount, setAmount] = useState('');
  const [quote, setQuote] = useState<Quote>();
  const [done, setDone] = useState<Transaction>();
  const [form, setForm] = useState({ fullName: '', countryCode: '', currencyCode: '', payoutMethod: 'orange_money' as PayoutMethod });
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  async function run(action: () => Promise<unknown>) {
    setBusy(true); setError(undefined);
    try { await action(); } catch (e) { setError((e as Error).message); }
    setBusy(false);
  }

  if (done) return <View>
    <Title>Transfert simulé enregistré</Title>
    <Card><Muted>Référence</Muted><Text style={big}>{done.reference}</Text><Muted>Statut : {done.status}</Muted></Card>
    <Button label="Nouveau transfert" onPress={() => { setDone(undefined); setQuote(undefined); setAmount(''); }} />
  </View>;

  if (quote) return <View>
    <Title>Confirmer</Title>
    <Card>
      <Muted>Vous envoyez {quote.source_amount} {quote.source_currency} + {quote.fee_amount} de frais</Muted>
      <Muted>Taux : {quote.exchange_rate}</Muted>
      <Text style={big}>{quote.destination_amount} {quote.destination_currency}</Text>
      <Muted>pour {ben?.full_name} via {METHODS[ben?.payout_method ?? 'bank']} (simulé) · expire à {new Date(quote.expires_at).toLocaleTimeString('fr-FR')}</Muted>
    </Card>
    <ErrorText>{error}</ErrorText>
    {/* La clé dérive du devis : un nouvel essai ne peut pas débiter deux fois. */}
    <Button label="Confirmer le transfert" busy={busy} onPress={() => run(async () =>
      setDone(await api<Transaction>('/wallet/transfers', { method: 'POST', body: { quoteId: quote.id }, key: `quote-${quote.id}` })))} />
    <Button ghost label="Annuler" onPress={() => setQuote(undefined)} />
  </View>;

  const compatible = cors.data?.filter(x => ben && x.destination_country === ben.country_code && x.destination_currency === ben.currency_code);
  return <View>
    <Title>Envoyer</Title>
    <ErrorText>{error ?? bens.error ?? cors.error}</ErrorText>
    <Muted>1. Bénéficiaire</Muted>
    {bens.data?.map(b => <Button ghost key={b.id} selected={ben?.id === b.id} label={`${b.full_name} · ${METHODS[b.payout_method ?? 'bank']} · ${b.country_code} · ${b.currency_code}`}
      onPress={() => { setBen(b); setCorridor(undefined); }} />)}
    <Card>
      <Field label="Nom du nouveau bénéficiaire" value={form.fullName} autoCapitalize="words" onChangeText={v => setForm({ ...form, fullName: v })} />
      <Field label="Pays (code à 2 lettres, ex. SN)" value={form.countryCode} maxLength={2} onChangeText={v => setForm({ ...form, countryCode: v.toUpperCase() })} />
      <Field label="Devise (EUR, USD, MAD, XOF)" value={form.currencyCode} maxLength={3} onChangeText={v => setForm({ ...form, currencyCode: v.toUpperCase() })} />
      <Muted>Réception (simulation, sans lien avec ces services)</Muted>
      {(Object.keys(METHODS) as PayoutMethod[]).map(m => <Button ghost key={m} label={METHODS[m]} selected={form.payoutMethod === m}
        onPress={() => setForm({ ...form, payoutMethod: m })} />)}
      <Button label="Ajouter" busy={busy} onPress={() => run(async () => {
        await api('/wallet/beneficiaries', { method: 'POST', body: form });
        setForm({ fullName: '', countryCode: '', currencyCode: '', payoutMethod: 'orange_money' });
        await bens.reload();
      })} />
    </Card>
    {ben && <>
      <Muted>2. Trajet</Muted>
      {compatible?.length === 0 && <Muted>Aucun trajet ouvert vers ce pays pour le moment.</Muted>}
      {compatible?.map(x => <Button ghost key={x.id} selected={corridor?.id === x.id} label={`${x.source_currency} → ${x.destination_currency}`} onPress={() => setCorridor(x)} />)}
    </>}
    {ben && corridor && <>
      <Field label={`3. Montant (${corridor.source_currency})`} value={amount} keyboardType="decimal-pad" onChangeText={setAmount} />
      <Button label="Obtenir un devis" busy={busy} onPress={() => run(async () =>
        setQuote(await api<Quote>('/wallet/transfers/quote', { method: 'POST', body: { beneficiaryId: ben.id, corridorId: corridor.id, amount: Number(amount.replace(',', '.')) } })))} />
    </>}
  </View>;
}

export function Profile({ email }: { email?: string }) {
  return <View>
    <Title>Profil</Title>
    <Card><Muted>E-mail</Muted><Text style={big}>{email}</Text></Card>
    <Muted>La vérification d'identité n'est pas encore disponible.</Muted>
    <Button ghost label="Se déconnecter" onPress={() => { supabase.auth.signOut(); }} />
  </View>;
}
