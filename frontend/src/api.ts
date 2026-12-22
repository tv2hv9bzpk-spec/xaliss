import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

export const supabase = createClient(
  process.env.EXPO_PUBLIC_SUPABASE_URL!,
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!,
  { auth: { storage: AsyncStorage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false } },
);

export async function api<T>(path: string, init: { method?: string; body?: unknown; key?: string } = {}): Promise<T> {
  const { data } = await supabase.auth.getSession();
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), 15000);
  const res = await fetch(`${process.env.EXPO_PUBLIC_API_URL}${path}`, {
    signal: abort.signal,
    method: init.method ?? 'GET',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${data.session?.access_token ?? ''}`,
      ...(init.key ? { 'Idempotency-Key': init.key } : {}),
    },
    body: init.body ? JSON.stringify(init.body) : undefined,
  }).catch(() => {
    throw new Error('Serveur injoignable. Vérifiez le Wi-Fi et l’adresse EXPO_PUBLIC_API_URL.');
  }).finally(() => clearTimeout(timer));
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error([json.message].flat().filter(Boolean).join(', ') || `Erreur ${res.status}`);
  return json as T;
}

export type Wallet = { id: string; currency_code: string; status: string; wallet_balances: { balance: number } | { balance: number }[] | null };
export type Beneficiary = { id: string; full_name: string; country_code: string; currency_code: string; payout_method: PayoutMethod | null };
export type PayoutMethod = 'orange_money' | 'wave' | 'bank';
export const METHODS: Record<PayoutMethod, string> = { orange_money: 'Orange Money', wave: 'Wave', bank: 'Compte bancaire' };
export type Corridor = { id: string; source_currency: string; destination_currency: string; destination_country: string };
export type Quote = { id: string; source_amount: number; fee_amount: number; exchange_rate: number; destination_amount: number; source_currency: string; destination_currency: string; expires_at: string };
export type Transaction = { id: string; reference: string; type: string; amount: number; fee_amount: number; currency_code: string; status: string; is_simulated: boolean; created_at: string };
