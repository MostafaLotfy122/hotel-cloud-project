// Dynamic Revenue Engine (event-driven worker).
// Reacts to "booking.created" and "competitor.price" events and adjusts the
// rate multiplier for a hotel + room type. In production this runs as a
// separate worker fed by SQS/EventBridge; here it runs in-process.
const { EventEmitter } = require('events');
const { pool } = require('./db');
const log = require('./log');

const bus = new EventEmitter();
const MIN = 0.8;
const MAX = 1.6;
const clamp = (v) => Math.min(MAX, Math.max(MIN, Math.round(v * 100) / 100));

function seasonalBoost(date = new Date()) {
  const m = date.getUTCMonth() + 1; // peak: summer and December holidays
  return [6, 7, 8, 12].includes(m) ? 0.15 : 0;
}

async function occupancy(hotelId, roomType, day) {
  const { rows } = await pool.query(
    `SELECT
       (SELECT count(*) FROM rooms WHERE hotel_id=$1 AND room_type=$2)::float AS total,
       (SELECT count(*) FROM bookings b JOIN rooms r ON r.id=b.room_id
         WHERE r.hotel_id=$1 AND r.room_type=$2 AND b.status='confirmed'
           AND daterange(b.check_in,b.check_out,'[)') @> $3::date)::float AS booked`,
    [hotelId, roomType, day]
  );
  const { total, booked } = rows[0];
  return total ? booked / total : 0;
}

async function setMultiplier(hotelId, roomType, next, reason, occ) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const cur = await client.query(
      'SELECT multiplier FROM rate_multipliers WHERE hotel_id=$1 AND room_type=$2 FOR UPDATE',
      [hotelId, roomType]
    );
    const old = cur.rows.length ? Number(cur.rows[0].multiplier) : 1;
    const value = clamp(next);
    if (value !== old) {
      await client.query(
        `INSERT INTO rate_multipliers (hotel_id, room_type, multiplier, updated_at)
         VALUES ($1,$2,$3,now())
         ON CONFLICT (hotel_id, room_type) DO UPDATE SET multiplier=$3, updated_at=now()`,
        [hotelId, roomType, value]
      );
      await client.query(
        `INSERT INTO price_events (hotel_id, room_type, old_multiplier, new_multiplier, reason, occupancy)
         VALUES ($1,$2,$3,$4,$5,$6)`,
        [hotelId, roomType, old, value, reason, occ]
      );
      log.info('price_updated', { hotelId, roomType, old, value, reason, occupancy: occ });
    }
    await client.query('COMMIT');
    return value;
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
}

bus.on('booking.created', async ({ hotelId, roomType, checkIn }) => {
  try {
    const occ = await occupancy(hotelId, roomType, checkIn);
    const next = 1 + (occ - 0.5) * 0.8 + seasonalBoost(new Date(checkIn));
    await setMultiplier(hotelId, roomType, next, 'occupancy', Math.round(occ * 100) / 100);
  } catch (e) {
    log.error('pricing_worker_failed', { error: e.message });
  }
});

bus.on('competitor.price', async ({ hotelId, roomType, competitorPrice, ourPrice, current }) => {
  try {
    // Undercut a cheaper competitor by up to 5%, or recover 5% when we are cheaper.
    const next = competitorPrice < ourPrice ? current * 0.95 : current * 1.05;
    await setMultiplier(hotelId, roomType, next, `competitor:${competitorPrice}`, null);
  } catch (e) {
    log.error('pricing_worker_failed', { error: e.message });
  }
});

module.exports = { bus, clamp, seasonalBoost };
