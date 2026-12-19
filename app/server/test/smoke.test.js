// Smoke tests. Run against any running instance:
//   BASE_URL=http://localhost:3000 npm test
// FULL=false limits the run to read-only checks (used after deploying to AWS).
const test = require('node:test');
const assert = require('node:assert');

const BASE = (process.env.BASE_URL || 'http://localhost:3000').replace(/\/$/, '');
const FULL = process.env.FULL !== 'false';
const ADMIN = process.env.ADMIN_KEY || 'dev-admin-key';
// Lets the CI runner pass the Cloudflare WAF "skip" rule for trusted smoke tests.
const EXTRA = process.env.SMOKE_TOKEN ? { 'x-smoke-token': process.env.SMOKE_TOKEN } : {};

const day = (offset) => new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10);
const j = async (path, opts = {}) => {
  const res = await fetch(BASE + path, { ...opts, headers: { 'content-type': 'application/json', ...EXTRA, ...(opts.headers || {}) } });
  const text = await res.text();
  let body; try { body = JSON.parse(text); } catch { body = text; }
  return { status: res.status, body };
};

test('health endpoint reports database up', async () => {
  const r = await j('/health');
  assert.strictEqual(r.status, 200);
  assert.strictEqual(r.body.db, 'up');
});

test('hotels are listed', async () => {
  const r = await j('/api/hotels');
  assert.strictEqual(r.status, 200);
  assert.ok(r.body.length >= 3);
});

test('availability returns priced rooms', async () => {
  const r = await j(`/api/availability?hotel_id=1&check_in=${day(200)}&check_out=${day(202)}`);
  assert.strictEqual(r.status, 200);
  assert.ok(r.body.length > 0);
  assert.ok(r.body[0].nightly_price > 0);
});

test('bad input is rejected', async () => {
  const r = await j('/api/availability?hotel_id=1&check_in=nope&check_out=x');
  assert.strictEqual(r.status, 400);
});

test('OTA gateway rejects calls without a partner key', async () => {
  const r = await j(`/api/ota/availability?hotel_id=1&check_in=${day(200)}&check_out=${day(201)}`);
  assert.strictEqual(r.status, 401);
});

test('booking works, double-booking is refused, GDPR erasure works', { skip: !FULL }, async () => {
  const offset = 300 + Math.floor(Math.random() * 300);
  const ci = day(offset); const co = day(offset + 2);
  const rooms = await j(`/api/availability?hotel_id=2&check_in=${ci}&check_out=${co}`);
  const room = rooms.body[0];
  const email = `smoke-${Date.now()}@example.com`;
  const payload = { room_id: room.room_id, check_in: ci, check_out: co, card_number: '4242 4242 4242 4242', guest: { full_name: 'Smoke Test', email } };

  const first = await j('/api/bookings', { method: 'POST', body: JSON.stringify(payload) });
  assert.strictEqual(first.status, 201);
  assert.match(first.body.payment.token, /^tok_/);
  assert.ok(!JSON.stringify(first.body).includes('4242424242424242'), 'card number must never be returned');

  // Two parallel attempts for the same room and dates: both must fail.
  const [a, b] = await Promise.all([
    j('/api/bookings', { method: 'POST', body: JSON.stringify({ ...payload, guest: { full_name: 'X', email: 'x' + email } }) }),
    j('/api/bookings', { method: 'POST', body: JSON.stringify({ ...payload, guest: { full_name: 'Y', email: 'y' + email } }) }),
  ]);
  assert.deepStrictEqual([a.status, b.status], [409, 409]);

  const loyalty = await j(`/api/loyalty/${email}`);
  assert.ok(loyalty.body.loyalty_points > 0);

  const erase = await j(`/api/guests/${email}`, { method: 'DELETE', headers: { 'x-admin-key': ADMIN } });
  assert.strictEqual(erase.status, 200);
  assert.strictEqual((await j(`/api/loyalty/${email}`)).status, 404);
});
