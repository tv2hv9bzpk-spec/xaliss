// Version hébergée de l'API (mêmes routes que backend/, pour l'application web).
import { createClient } from 'npm:@supabase/supabase-js@2';

const url = Deno.env.get('SUPABASE_URL')!;
const anon = Deno.env.get('SUPABASE_ANON_KEY')!;
const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });

const cors = {
  'Access-Control-Allow-Origin': '*', // jeton Bearer uniquement, aucun cookie
  'Access-Control-Allow-Headers': 'authorization, content-type, idempotency-key, apikey',
  'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
};
const reply = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

class Fail extends Error { constructor(readonly status: number, message: string) { super(message); } }
const STATUS: Record<string, number> = { P0001: 422, P0002: 404, '22023': 400, '23505': 409, '23514': 422, '42501': 403 };
function unwrap<T>({ data, error }: { data: T; error: { code?: string; message: string } | null }): T {
  if (!error) return data;
  console.error(error.code, error.message);
  const status = STATUS[error.code ?? ''] ?? 500;
  const safe = error.code === 'P0001' || error.code === '22023';
  throw new Fail(status, safe ? error.message : status === 500 ? 'Erreur interne' : 'Opération refusée');
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const need = (ok: boolean, message: string) => { if (!ok) throw new Fail(400, message); };
const BENEFICIARY = 'id, full_name, country_code, currency_code, account_reference, is_favorite, payout_method';
const TRANSACTION = 'id, reference, type, amount, fee_amount, currency_code, status, is_simulated, beneficiary_id, created_at';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  try {
    const path = new URL(req.url).pathname.replace(/^.*?\/api(?=\/|$)/, '');
    const route = `${req.method} ${path}`;
    if (route === 'GET /health') return reply(200, { status: 'ok' });

    const token = req.headers.get('authorization')?.replace(/^Bearer /, '') ?? '';
    const { data: auth } = await admin.auth.getUser(token);
    if (!token || !auth.user) throw new Fail(401, 'Session expirée, reconnectez-vous');
    const uid = auth.user.id; // identité toujours issue du jeton, jamais du corps
    const db = createClient(url, anon, { auth: { persistSession: false }, global: { headers: { Authorization: `Bearer ${token}` } } });
    const body = req.method === 'POST' ? await req.json().catch(() => ({})) ?? {} : {};

    switch (route) {
      case 'GET /wallet/me':
        return reply(200, { wallets: unwrap(await db.from('wallets').select('id, currency_code, status, wallet_balances(balance)').eq('user_id', uid).order('currency_code')) });
      case 'GET /wallet/transactions':
        return reply(200, unwrap(await db.from('transactions').select(TRANSACTION).eq('user_id', uid).order('created_at', { ascending: false }).limit(50)));
      case 'GET /wallet/corridors':
        return reply(200, unwrap(await db.from('transfer_corridors').select('id, source_country, destination_country, source_currency, destination_currency, min_amount, max_amount').eq('status', 'active')));
      case 'GET /wallet/beneficiaries':
        return reply(200, unwrap(await db.from('beneficiaries').select(BENEFICIARY).eq('user_id', uid).is('deleted_at', null).order('full_name')));
      case 'POST /wallet/beneficiaries': {
        const name = typeof body.fullName === 'string' ? body.fullName.trim() : '';
        need(name.length >= 2 && name.length <= 120, 'Nom invalide');
        need(/^[A-Z]{2}$/.test(body.countryCode), 'Pays invalide (2 lettres)');
        need(['EUR', 'USD', 'MAD', 'XOF'].includes(body.currencyCode), 'Devise invalide');
        need(['orange_money', 'wave', 'bank'].includes(body.payoutMethod ?? 'bank'), 'Mode de réception invalide');
        return reply(201, unwrap(await admin.from('beneficiaries').insert({ user_id: uid, full_name: name, country_code: body.countryCode, currency_code: body.currencyCode, payout_method: body.payoutMethod ?? 'bank' }).select(BENEFICIARY).single()));
      }
      case 'POST /wallet/transfers/quote': {
        need(UUID.test(body.beneficiaryId) && UUID.test(body.corridorId), 'Sélection invalide');
        need(typeof body.amount === 'number' && body.amount >= 0.01, 'Montant invalide');
        return reply(201, unwrap(await admin.rpc('create_transfer_quote', { p_user_id: uid, p_beneficiary_id: body.beneficiaryId, p_corridor_id: body.corridorId, p_amount: body.amount })));
      }
      case 'POST /wallet/transfers': {
        const key = req.headers.get('idempotency-key') ?? '';
        need(UUID.test(body.quoteId), 'Devis invalide');
        need(key.length >= 8 && key.length <= 128, 'Clé d’idempotence requise');
        return reply(201, unwrap(await admin.rpc('execute_simulated_transfer', { p_user_id: uid, p_quote_id: body.quoteId, p_idempotency_key: key })));
      }
    }
    throw new Fail(404, 'Route inconnue');
  } catch (e) {
    if (e instanceof Fail) return reply(e.status, { message: e.message });
    console.error(e);
    return reply(500, { message: 'Erreur interne' });
  }
});
