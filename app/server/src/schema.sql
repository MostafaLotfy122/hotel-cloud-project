-- Central Reservation Datastore (PostgreSQL on Amazon RDS)
-- The EXCLUDE constraint is what makes double-booking impossible:
-- two confirmed bookings for the same room can never have overlapping dates,
-- even when requests arrive at the same millisecond from different time zones.
CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE TABLE IF NOT EXISTS hotels (
  id        SERIAL PRIMARY KEY,
  name      TEXT NOT NULL,
  city      TEXT NOT NULL,
  country   TEXT NOT NULL,
  timezone  TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS rooms (
  id          SERIAL PRIMARY KEY,
  hotel_id    INT  NOT NULL REFERENCES hotels(id),
  room_number TEXT NOT NULL,
  room_type   TEXT NOT NULL CHECK (room_type IN ('standard','deluxe','suite')),
  base_price  NUMERIC(10,2) NOT NULL,
  image_key   TEXT,
  UNIQUE (hotel_id, room_number)
);

CREATE TABLE IF NOT EXISTS guests (
  id             SERIAL PRIMARY KEY,
  full_name      TEXT NOT NULL,
  email          TEXT NOT NULL UNIQUE,
  loyalty_points INT  NOT NULL DEFAULT 0,
  payment_token  TEXT,          -- PCI-DSS: only a token is stored, never the card number
  card_last4     CHAR(4),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS bookings (
  id          SERIAL PRIMARY KEY,
  room_id     INT  NOT NULL REFERENCES rooms(id),
  guest_id    INT  NOT NULL REFERENCES guests(id),
  check_in    DATE NOT NULL,
  check_out   DATE NOT NULL,
  total_price NUMERIC(10,2) NOT NULL,
  channel     TEXT NOT NULL DEFAULT 'web' CHECK (channel IN ('web','mobile','ota')),
  ota_partner TEXT,
  status      TEXT NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed','cancelled')),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (check_out > check_in)
);

DO $$ BEGIN
  ALTER TABLE bookings ADD CONSTRAINT no_double_booking
    EXCLUDE USING gist (room_id WITH =, daterange(check_in, check_out, '[)') WITH &&)
    WHERE (status = 'confirmed');
EXCEPTION WHEN duplicate_object OR duplicate_table THEN NULL;
END $$;

-- Dynamic Revenue Engine state
CREATE TABLE IF NOT EXISTS rate_multipliers (
  hotel_id   INT  NOT NULL REFERENCES hotels(id),
  room_type  TEXT NOT NULL,
  multiplier NUMERIC(4,2) NOT NULL DEFAULT 1.00,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (hotel_id, room_type)
);

CREATE TABLE IF NOT EXISTS price_events (
  id             SERIAL PRIMARY KEY,
  hotel_id       INT  NOT NULL,
  room_type      TEXT NOT NULL,
  old_multiplier NUMERIC(4,2) NOT NULL,
  new_multiplier NUMERIC(4,2) NOT NULL,
  reason         TEXT NOT NULL,
  occupancy      NUMERIC(5,2),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- GDPR right-to-be-forgotten audit trail (no personal data kept here)
CREATE TABLE IF NOT EXISTS gdpr_requests (
  id           SERIAL PRIMARY KEY,
  guest_id     INT NOT NULL,
  requested_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  action       TEXT NOT NULL
);
