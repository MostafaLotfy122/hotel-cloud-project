// Global Property Reservation & Dynamic Pricing Engine - mock API server.
// Stateless: every request carries everything it needs, all state lives in
// PostgreSQL, so any number of identical containers can run behind a load balancer.
const express = require('express');
const os = require('os');
const crypto = require('crypto');
const { pool, migrate } = require('./db');
const { bus } = require('./pricing');
const { tokenize } = require('./tokenize');
const log = require('./log');

const app = express();
app.use(express.json({ limit: '20kb' }));
app.disable('x-powered-by');

const VERSION = process.env.APP_VERSION || 'dev';
const OTA_KEYS = (process.env.OTA_KEYS || 'demo-ota-key').split(',').map((s) => s.trim()).filter(Boolean);
const ADMIN_KEY = process.env.ADMIN_KEY || 'dev-admin-key';

// Request logging (one JSON line per request, picked up by CloudWatch metric filters)
app.use((req, res, next) => {
  const start = process.hrtime.bigint();
  req.id = req.get('x-request-id') || crypto.randomUUID();
  res.set('x-request-id', req.id);
  res.on('finish', () => {
    log.info('http_request', {
      requestId: req.id, method: req.method, path: req.path, status: res.statusCode,
      ms: Number(process.hrtime.bigint() - start) / 1e6,
    });
  });
  next();
});

const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s || '') && !Number.isNaN(Date.parse(s));
const nights = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);
const safeEq = (a, b) => {
  const x = Buffer.from(String(a || '')); const y = Buffer.from(String(b || ''));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

function requireAdmin(req, res, next) {
  if (!safeEq(req.get('x-admin-key'), ADMIN_KEY)) return res.status(401).json({ error: 'admin key required' });
  next();
}
function requirePartner(req, res, next) {
  const key = req.get('x-partner-key');
  if (!OTA_KEYS.some((k) => safeEq(k, key))) return res.status(401).json({ error: 'invalid partner key' });
  next();
}

// ---------- Health ----------
app.get('/health', wrap(async (req, res) => {
  let db = 'up';
  try { await pool.query('SELECT 1'); } catch { db = 'down'; }
  res.status(db === 'up' ? 200 : 503).json({ status: db === 'up' ? 'ok' : 'degraded', db, version: VERSION, host: os.hostname() });
}));

// ---------- Catalogue & availability ----------
app.get('/api/hotels', wrap(async (req, res) => {
  const { rows } = await pool.query('SELECT id, name, city, country, timezone FROM hotels ORDER BY id');
  res.json(rows);
}));

async function availability(hotelId, checkIn, checkOut) {
  const { rows } = await pool.query(
    `SELECT r.id AS room_id, r.room_number, r.room_type, r.base_price, r.image_key,
            COALESCE(m.multiplier, 1)::float AS multiplier
       FROM rooms r
       LEFT JOIN rate_multipliers m ON m.hotel_id = r.hotel_id AND m.room_type = r.room_type
      WHERE r.hotel_id = $1
        AND NOT EXISTS (
          SELECT 1 FROM bookings b
           WHERE b.room_id = r.id AND b.status = 'confirmed'
             AND daterange(b.check_in, b.check_out, '[)') && daterange($2::date, $3::date, '[)'))
      ORDER BY r.base_price, r.room_number`,
    [hotelId, checkIn, checkOut]
  );
  const n = nights(checkIn, checkOut);
  return rows.map((r) => {
    const nightly = Math.round(Number(r.base_price) * r.multiplier * 100) / 100;
    return { ...r, base_price: Number(r.base_price), nightly_price: nightly, nights: n, total_price: Math.round(nightly * n * 100) / 100 };
  });
}

function validateStay(q) {
  const hotelId = Number(q.hotel_id);
  if (!Number.isInteger(hotelId) || hotelId < 1) return 'hotel_id is required';
  if (!isDate(q.check_in) || !isDate(q.check_out)) return 'check_in and check_out must be YYYY-MM-DD';
  const n = nights(q.check_in, q.check_out);
  if (n < 1 || n > 30) return 'stay must be between 1 and 30 nights';
  return null;
}

app.get('/api/availability', wrap(async (req, res) => {
  const err = validateStay(req.query);
  if (err) return res.status(400).json({ error: err });
  res.json(await availability(Number(req.query.hotel_id), req.query.check_in, req.query.check_out));
}));

// ---------- OTA partner gateway ----------
app.get('/api/ota/availability', requirePartner, wrap(async (req, res) => {
  const err = validateStay(req.query);
  if (err) return res.status(400).json({ error: err });
  const rooms = await availability(Number(req.query.hotel_id), req.query.check_in, req.query.check_out);
  res.json({ partner_rate: true, rooms: rooms.map((r) => ({ ...r, total_price: Math.round(r.total_price * 0.9 * 100) / 100 })) });
}));

// ---------- Booking (double-booking safe) ----------
app.post('/api/bookings', wrap(async (req, res) => {
  const b = req.body || {};
  const roomId = Number(b.room_id);
  if (!Number.isInteger(roomId)) return res.status(400).json({ error: 'room_id is required' });
  if (!isDate(b.check_in) || !isDate(b.check_out) || nights(b.check_in, b.check_out) < 1)
    return res.status(400).json({ error: 'invalid dates' });
  const email = String(b.guest?.email || '').trim().toLowerCase();
  const name = String(b.guest?.full_name || '').trim();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || !name) return res.status(400).json({ error: 'guest name and email required' });
  const card = tokenize(b.card_number);
  if (!card) return res.status(400).json({ error: 'invalid card number' });
  const channel = ['web', 'mobile', 'ota'].includes(b.channel) ? b.channel : 'web';

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const room = await client.query(
      `SELECT r.id, r.hotel_id, r.room_type, r.base_price, COALESCE(m.multiplier,1)::float AS multiplier
         FROM rooms r LEFT JOIN rate_multipliers m ON m.hotel_id=r.hotel_id AND m.room_type=r.room_type
        WHERE r.id=$1`, [roomId]);
    if (!room.rows.length) { await client.query('ROLLBACK'); return res.status(404).json({ error: 'room not found' }); }
    const r = room.rows[0];
    const total = Math.round(Number(r.base_price) * r.multiplier * nights(b.check_in, b.check_out) * 100) / 100;

    const guest = await client.query(
      `INSERT INTO guests (full_name, email, payment_token, card_last4) VALUES ($1,$2,$3,$4)
       ON CONFLICT (email) DO UPDATE SET full_name=EXCLUDED.full_name, payment_token=EXCLUDED.payment_token, card_last4=EXCLUDED.card_last4
       RETURNING id`, [name, email, card.token, card.last4]);
    const guestId = guest.rows[0].id;

    const booking = await client.query(
      `INSERT INTO bookings (room_id, guest_id, check_in, check_out, total_price, channel, ota_partner)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id, created_at`,
      [roomId, guestId, b.check_in, b.check_out, total, channel, channel === 'ota' ? String(b.ota_partner || 'unknown') : null]);
    const points = Math.floor(total);
    await client.query('UPDATE guests SET loyalty_points = loyalty_points + $1 WHERE id=$2', [points, guestId]);
    await client.query('COMMIT');

    bus.emit('booking.created', { hotelId: r.hotel_id, roomType: r.room_type, checkIn: b.check_in });
    log.info('booking_created', { bookingId: booking.rows[0].id, roomId, channel, total });
    res.status(201).json({
      booking_id: booking.rows[0].id, room_id: roomId, check_in: b.check_in, check_out: b.check_out,
      total_price: total, loyalty_points_earned: points, payment: { token: card.token, last4: card.last4 },
    });
  } catch (e) {
    await client.query('ROLLBACK').catch(() => {});
    if (e.code === '23P01') { // exclusion_violation -> room already booked for those dates
      log.warn('booking_conflict', { roomId, check_in: b.check_in, check_out: b.check_out });
      return res.status(409).json({ error: 'room already booked for these dates' });
    }
    throw e;
  } finally {
    client.release();
  }
}));

app.get('/api/bookings/:id', wrap(async (req, res) => {
  const { rows } = await pool.query(
    `SELECT b.id, b.room_id, r.room_number, h.name AS hotel, b.check_in, b.check_out, b.total_price, b.channel, b.status
       FROM bookings b JOIN rooms r ON r.id=b.room_id JOIN hotels h ON h.id=r.hotel_id WHERE b.id=$1`, [Number(req.params.id) || 0]);
  if (!rows.length) return res.status(404).json({ error: 'not found' });
  res.json(rows[0]);
}));

// ---------- Loyalty ----------
app.get('/api/loyalty/:email', wrap(async (req, res) => {
  const { rows } = await pool.query('SELECT loyalty_points, card_last4 FROM guests WHERE email=$1', [req.params.email.toLowerCase()]);
  if (!rows.length) return res.status(404).json({ error: 'guest not found' });
  res.json(rows[0]);
}));

// ---------- Dynamic pricing ----------
app.get('/api/pricing/events', wrap(async (req, res) => {
  const { rows } = await pool.query('SELECT * FROM price_events ORDER BY id DESC LIMIT 20');
  res.json(rows);
}));

app.post('/api/events/competitor', requireAdmin, wrap(async (req, res) => {
  const { hotel_id, room_type, competitor_price } = req.body || {};
  const { rows } = await pool.query(
    `SELECT r.base_price, COALESCE(m.multiplier,1)::float AS multiplier FROM rooms r
       LEFT JOIN rate_multipliers m ON m.hotel_id=r.hotel_id AND m.room_type=r.room_type
      WHERE r.hotel_id=$1 AND r.room_type=$2 LIMIT 1`, [Number(hotel_id), room_type]);
  if (!rows.length || !(Number(competitor_price) > 0)) return res.status(400).json({ error: 'invalid event' });
  bus.emit('competitor.price', {
    hotelId: Number(hotel_id), roomType: room_type, competitorPrice: Number(competitor_price),
    ourPrice: Number(rows[0].base_price) * rows[0].multiplier, current: rows[0].multiplier,
  });
  res.status(202).json({ accepted: true });
}));

// ---------- GDPR right to be forgotten ----------
app.delete('/api/guests/:email', requireAdmin, wrap(async (req, res) => {
  const email = req.params.email.toLowerCase();
  const { rows } = await pool.query(
    `UPDATE guests SET full_name='REDACTED', email='deleted-' || id || '@redacted.invalid',
            payment_token=NULL, card_last4=NULL, loyalty_points=0
      WHERE email=$1 RETURNING id`, [email]);
  if (!rows.length) return res.status(404).json({ error: 'guest not found' });
  await pool.query(`INSERT INTO gdpr_requests (guest_id, action) VALUES ($1,'anonymised')`, [rows[0].id]);
  log.info('gdpr_erasure', { guestId: rows[0].id });
  res.json({ erased: true, guest_id: rows[0].id });
}));

app.use((req, res) => res.status(404).json({ error: 'not found' }));
app.use((err, req, res, _next) => {
  log.error('unhandled_error', { requestId: req.id, error: err.message });
  res.status(500).json({ error: 'internal error', requestId: req.id });
});

const PORT = Number(process.env.PORT || 3000);
async function start() {
  for (let i = 1; i <= 10; i++) {
    try { await migrate(); break; } catch (e) {
      log.warn('db_not_ready', { attempt: i, error: e.message });
      if (i === 10) throw e;
      await new Promise((r) => setTimeout(r, 3000));
    }
  }
  const server = app.listen(PORT, () => log.info('server_started', { port: PORT, version: VERSION }));
  const stop = () => server.close(() => pool.end().then(() => process.exit(0)));
  process.on('SIGTERM', stop);
  process.on('SIGINT', stop);
}

if (require.main === module) start().catch((e) => { log.error('startup_failed', { error: e.message }); process.exit(1); });
module.exports = app;
