-- Arunachal Trip Splitter: database schema (PostgreSQL / Supabase)
-- All money is stored as whole paise (BIGINT).

CREATE TABLE trips (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  owner_token TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX trips_owner_token_idx ON trips (owner_token);

CREATE TABLE participants (
  id SERIAL PRIMARY KEY,
  trip_id INT NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  UNIQUE (trip_id, name)
);

CREATE TABLE expenses (
  id SERIAL PRIMARY KEY,
  trip_id INT NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
  description TEXT NOT NULL,
  paid_by INT NOT NULL REFERENCES participants(id) ON DELETE CASCADE,
  amount_paise BIGINT NOT NULL CHECK (amount_paise > 0),
  split_type TEXT NOT NULL CHECK (split_type IN ('equal', 'subset', 'itemized')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE expense_shares (
  id SERIAL PRIMARY KEY,
  expense_id INT NOT NULL REFERENCES expenses(id) ON DELETE CASCADE,
  participant_id INT NOT NULL REFERENCES participants(id) ON DELETE CASCADE,
  share_paise BIGINT NOT NULL CHECK (share_paise >= 0),
  UNIQUE (expense_id, participant_id)
);

CREATE TABLE expense_items (
  id SERIAL PRIMARY KEY,
  expense_id INT NOT NULL REFERENCES expenses(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  price_paise BIGINT NOT NULL CHECK (price_paise >= 0),
  gst_percent NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (gst_percent >= 0)
);

CREATE TABLE item_eaters (
  item_id INT NOT NULL REFERENCES expense_items(id) ON DELETE CASCADE,
  participant_id INT NOT NULL REFERENCES participants(id) ON DELETE CASCADE,
  PRIMARY KEY (item_id, participant_id)
);

CREATE TABLE settlements (
  id SERIAL PRIMARY KEY,
  trip_id INT NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
  from_participant INT NOT NULL REFERENCES participants(id) ON DELETE CASCADE,
  to_participant INT NOT NULL REFERENCES participants(id) ON DELETE CASCADE,
  amount_paise BIGINT NOT NULL CHECK (amount_paise > 0),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  CHECK (from_participant <> to_participant)
);