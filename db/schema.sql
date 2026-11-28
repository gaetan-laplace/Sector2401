-- Sector2401 : schema PostgreSQL (E0/E1).
CREATE TABLE IF NOT EXISTS ticks (
  tick BIGINT PRIMARY KEY,
  payload JSONB NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS players (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pseudo TEXT UNIQUE NOT NULL,
  email TEXT UNIQUE NOT NULL,
  email_verified BOOLEAN DEFAULT FALSE,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  last_seen_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS orders (
  id BIGSERIAL PRIMARY KEY,
  player_id UUID REFERENCES players(id),
  tick BIGINT NOT NULL,
  kind TEXT NOT NULL,
  payload JSONB NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS fleets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID REFERENCES players(id),
  origin_planet TEXT NOT NULL,
  location_planet TEXT,
  ships JSONB NOT NULL,
  cargo JSONB,
  usure_pct REAL DEFAULT 0,
  quai_since_tick BIGINT
);

CREATE TABLE IF NOT EXISTS techs (
  player_id UUID REFERENCES players(id),
  season_numero INT NOT NULL,
  techs JSONB NOT NULL,
  PRIMARY KEY (player_id, season_numero)
);

CREATE TABLE IF NOT EXISTS seasons (
  numero INT PRIMARY KEY,
  seed BIGINT NOT NULL,
  phase TEXT NOT NULL,
  tick_debut BIGINT,
  seuils JSONB NOT NULL,
  revelation_seuils_tick BIGINT
);

CREATE TABLE IF NOT EXISTS reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tick BIGINT NOT NULL,
  kind TEXT NOT NULL,
  visible_to JSONB NOT NULL,
  payload JSONB NOT NULL
);

CREATE TABLE IF NOT EXISTS debris (
  id BIGSERIAL PRIMARY KEY,
  system_key TEXT NOT NULL,
  slot INT NOT NULL,
  metal BIGINT DEFAULT 0,
  cristal BIGINT DEFAULT 0,
  created_at_tick BIGINT
);
