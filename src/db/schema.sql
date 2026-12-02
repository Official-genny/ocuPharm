CREATE TABLE IF NOT EXISTS medications (
  rxcui TEXT PRIMARY KEY,
  route TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS adverse_event_reports (
  rxcui TEXT NOT NULL REFERENCES medications(rxcui) ON DELETE CASCADE,
  report_id TEXT NOT NULL,
  received_date TEXT,
  serious TEXT,
  PRIMARY KEY (rxcui, report_id)
);

CREATE TABLE IF NOT EXISTS adverse_event_reactions (
  rxcui TEXT NOT NULL,
  report_id TEXT NOT NULL,
  reaction_index INTEGER NOT NULL,
  term TEXT,
  outcome TEXT,
  organ_category TEXT NOT NULL,
  PRIMARY KEY (rxcui, report_id, reaction_index),
  FOREIGN KEY (rxcui, report_id)
    REFERENCES adverse_event_reports(rxcui, report_id)
    ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS adverse_event_reactions_category_index
  ON adverse_event_reactions (organ_category);

CREATE TABLE IF NOT EXISTS adverse_event_pages (
  rxcui TEXT NOT NULL REFERENCES medications(rxcui) ON DELETE CASCADE,
  page INTEGER NOT NULL,
  response JSONB NOT NULL,
  fetched_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (rxcui, page)
);

CREATE TABLE IF NOT EXISTS users (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (
    role IN ('student', 'researcher', 'healthcare-professional', 'patient')
  ),
  email_verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS email_verification_tokens (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  consumed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS email_verification_tokens_user_id_index
  ON email_verification_tokens (user_id);

CREATE TABLE IF NOT EXISTS auth_sessions (
  sid VARCHAR NOT NULL PRIMARY KEY,
  sess JSON NOT NULL,
  expire TIMESTAMP(6) NOT NULL
);

CREATE INDEX IF NOT EXISTS auth_sessions_expire_index
  ON auth_sessions (expire);
