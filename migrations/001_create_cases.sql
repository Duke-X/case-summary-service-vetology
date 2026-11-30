CREATE TABLE cases (
  id          INTEGER PRIMARY KEY,
  clinic_id   TEXT NOT NULL,
  species     TEXT NOT NULL,
  patient_name TEXT NOT NULL,
  owner_name  TEXT NOT NULL,
  owner_phone TEXT NOT NULL,
  findings    TEXT NOT NULL,
  status      TEXT NOT NULL CHECK (status IN ('draft', 'final')),
  created_at  TEXT NOT NULL
);

CREATE INDEX idx_cases_clinic ON cases (clinic_id, status, created_at);