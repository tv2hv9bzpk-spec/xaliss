// Tests HTTP de l'API, Supabase simulé (aucun appel réseau).
const test = require('node:test');
const assert = require('node:assert');
require('reflect-metadata');
const { Test } = require('@nestjs/testing');
const { AppModule } = require('../dist/app.module');
const { configure } = require('../dist/setup');
const { SupabaseService } = require('../dist/supabase/supabase.module');

const calls = [];
let rpcResult = { data: { id: 'x' }, error: null };
const fake = {
  admin: {
    auth: { getUser: async t => t === 'good' ? { data: { user: { id: 'user-1' } }, error: null } : { data: {}, error: {} } },
    rpc: async (name, args) => { calls.push({ name, args }); return rpcResult; },
  },
  asUser: () => ({}),
};
const id = '11111111-1111-4111-8111-111111111111';
let app, base;

test.before(async () => {
  process.env.SUPABASE_URL = 'http://x'; process.env.SUPABASE_ANON_KEY = 'a'; process.env.SUPABASE_SERVICE_ROLE_KEY = 's';
  const mod = await Test.createTestingModule({ imports: [AppModule] }).overrideProvider(SupabaseService).useValue(fake).compile();
  app = mod.createNestApplication({ logger: false });
  configure(app);
  await app.listen(0);
  base = `http://127.0.0.1:${app.getHttpServer().address().port}/api/v1`;
});
test.after(() => app.close());

const post = (path, body, headers = {}) => fetch(base + path, {
  method: 'POST', body: JSON.stringify(body),
  headers: { 'content-type': 'application/json', authorization: 'Bearer good', ...headers },
});

test('santé publique', async () => assert.equal((await fetch(base + '/health')).status, 200));
test('refus sans jeton ou jeton invalide', async () => {
  assert.equal((await fetch(base + '/wallet/me')).status, 401);
  assert.equal((await post('/wallet/transfers', { quoteId: id }, { authorization: 'Bearer bad' })).status, 401);
});
test('le client ne peut pas imposer propriétaire ou frais', async () => {
  const r = await post('/wallet/transfers/quote', { beneficiaryId: id, corridorId: id, amount: 10, userId: 'autre', fee: 0 });
  assert.equal(r.status, 400);
});
test('montants invalides refusés', async () => {
  for (const amount of [0, -5, 1.234, '10']) {
    assert.equal((await post('/wallet/transfers/quote', { beneficiaryId: id, corridorId: id, amount })).status, 400);
  }
});
test('clé d’idempotence obligatoire', async () => assert.equal((await post('/wallet/transfers', { quoteId: id })).status, 400));
test('transfert : identité issue du jeton', async () => {
  calls.length = 0;
  assert.equal((await post('/wallet/transfers', { quoteId: id }, { 'idempotency-key': 'abcdefgh' })).status, 201);
  assert.deepEqual(calls[0], { name: 'execute_simulated_transfer', args: { p_user_id: 'user-1', p_quote_id: id, p_idempotency_key: 'abcdefgh' } });
});
test('erreurs SQL traduites sans fuite', async () => {
  rpcResult = { data: null, error: { code: 'XX000', message: 'secret interne' } };
  const r = await post('/wallet/transfers', { quoteId: id }, { 'idempotency-key': 'abcdefgh' });
  assert.equal(r.status, 500);
  assert.ok(!(await r.text()).includes('secret'));
  rpcResult = { data: null, error: { code: '42501', message: 'détail' } };
  assert.equal((await post('/wallet/transfers', { quoteId: id }, { 'idempotency-key': 'abcdefgh' })).status, 403);
});
test('limitation de débit sur les transferts', async () => {
  let last;
  for (let i = 0; i < 12; i++) last = (await post('/wallet/transfers', { quoteId: id }, { 'idempotency-key': 'abcdefgh' })).status;
  assert.equal(last, 429);
});
