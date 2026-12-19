// Mock PCI-DSS token vault. The card number (PAN) is validated, replaced by a
// keyed, irreversible token and dropped. Only the token and last 4 digits are
// stored. In production this is a PCI-certified vault (e.g. Stripe/Adyen).
const crypto = require('crypto');

function luhnValid(pan) {
  if (!/^\d{12,19}$/.test(pan)) return false;
  let sum = 0;
  let dbl = false;
  for (let i = pan.length - 1; i >= 0; i--) {
    let d = Number(pan[i]);
    if (dbl) { d *= 2; if (d > 9) d -= 9; }
    sum += d;
    dbl = !dbl;
  }
  return sum % 10 === 0;
}

function tokenize(rawPan) {
  const pan = String(rawPan || '').replace(/[\s-]/g, '');
  if (!luhnValid(pan)) return null;
  const key = process.env.TOKEN_KEY || 'dev-only-token-key';
  const token = 'tok_' + crypto.createHmac('sha256', key).update(pan).digest('hex').slice(0, 24);
  return { token, last4: pan.slice(-4) };
}

module.exports = { tokenize, luhnValid };
