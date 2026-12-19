// Client mock app: a stateless single page that talks to the API through the
// same origin (/api), so it works behind Cloudflare -> Nginx -> API.
const $ = (id) => document.getElementById(id);
let selected = null;

const money = (n) => '$' + Number(n).toFixed(2);
const day = (n) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);
$('checkIn').value = day(7);
$('checkOut').value = day(9);

async function api(path, opts = {}) {
  const res = await fetch(path, { ...opts, headers: { 'content-type': 'application/json' } });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error || res.statusText);
  return body;
}

function el(tag, text, cls) {
  const e = document.createElement(tag);
  if (text !== undefined) e.textContent = text;
  if (cls) e.className = cls;
  return e;
}

async function init() {
  try {
    const h = await api('/health');
    $('status').textContent = `API ${h.status} · DB ${h.db}`;
    $('status').classList.add('ok');
    $('version').textContent = `version ${h.version}`;
  } catch (e) {
    $('status').textContent = 'API unreachable';
    $('status').classList.add('bad');
  }
  const hotels = await api('/api/hotels').catch(() => []);
  for (const h of hotels) {
    const o = el('option', `${h.name} — ${h.city}, ${h.country}`);
    o.value = h.id;
    $('hotel').append(o);
  }
  loadPrices();
}

async function loadPrices() {
  const rows = await api('/api/pricing/events').catch(() => []);
  const box = $('prices');
  box.replaceChildren();
  if (!rows.length) return box.append(el('p', 'No price changes yet. Make a booking to trigger the pricing engine.', 'hint'));
  const t = el('table');
  t.append(row(['Hotel', 'Room type', 'Old ×', 'New ×', 'Reason', 'When'], 'th'));
  rows.forEach((r) => t.append(row([r.hotel_id, r.room_type, r.old_multiplier, r.new_multiplier, r.reason, new Date(r.created_at).toLocaleString()])));
  box.append(t);
}

function row(cells, tag = 'td') {
  const tr = el('tr');
  cells.forEach((c) => tr.append(el(tag, String(c))));
  return tr;
}

$('search').addEventListener('submit', async (e) => {
  e.preventDefault();
  const q = new URLSearchParams({ hotel_id: $('hotel').value, check_in: $('checkIn').value, check_out: $('checkOut').value });
  const box = $('results');
  box.replaceChildren(el('p', 'Searching…', 'hint'));
  try {
    const rooms = await api('/api/availability?' + q);
    box.replaceChildren();
    if (!rooms.length) return box.append(el('p', 'No rooms available for these dates.', 'hint'));
    const t = el('table');
    t.append(row(['Room', 'Type', 'Base', 'Tonight', 'Total', ''], 'th'));
    rooms.forEach((r) => {
      const tr = row([r.room_number, r.room_type, money(r.base_price), money(r.nightly_price), money(r.total_price)]);
      // Room photo served from S3 (bonus: S3 website assets). Hidden if not uploaded yet.
      const img = el('img', undefined, 'thumb');
      img.alt = r.room_type;
      img.addEventListener('error', () => img.remove());
      img.src = '/assets/' + r.image_key;
      tr.firstChild.prepend(img);
      const td = el('td');
      const b = el('button', 'Book');
      b.addEventListener('click', () => {
        selected = r;
        $('bookRoom').textContent = `${r.room_number} (${r.room_type}) — ${money(r.total_price)}`;
        $('bookCard').hidden = false;
        $('bookResult').replaceChildren();
        $('bookCard').scrollIntoView({ behavior: 'smooth' });
      });
      td.append(b);
      tr.append(td);
      t.append(tr);
    });
    box.append(t);
  } catch (err) {
    box.replaceChildren(el('p', err.message, 'error'));
  }
});

$('book').addEventListener('submit', async (e) => {
  e.preventDefault();
  const out = $('bookResult');
  try {
    const r = await api('/api/bookings', {
      method: 'POST',
      body: JSON.stringify({
        room_id: selected.room_id, check_in: $('checkIn').value, check_out: $('checkOut').value,
        card_number: $('card').value, channel: 'web',
        guest: { full_name: $('name').value, email: $('email').value },
      }),
    });
    out.replaceChildren(el('p', `Booking #${r.booking_id} confirmed. Paid with card •••• ${r.payment.last4} (token ${r.payment.token}). +${r.loyalty_points_earned} loyalty points.`, 'success'));
    setTimeout(loadPrices, 800);
  } catch (err) {
    out.replaceChildren(el('p', err.message, 'error'));
  }
});

$('loyalty').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    const r = await api('/api/loyalty/' + encodeURIComponent($('loyaltyEmail').value));
    $('loyaltyResult').replaceChildren(el('p', `${r.loyalty_points} points`, 'success'));
  } catch (err) {
    $('loyaltyResult').replaceChildren(el('p', err.message, 'error'));
  }
});

init();
