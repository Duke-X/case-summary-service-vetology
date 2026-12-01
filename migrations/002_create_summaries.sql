-- one stored summary per case
CREATE TABLE summaries (
  case_id    INTEGER PRIMARY KEY REFERENCES cases (id),
  summary    TEXT NOT NULL,
  follow_up  INTEGER NOT NULL CHECK (follow_up IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- one row for every call to the model
CREATE TABLE model_calls (
  id                INTEGER PRIMARY KEY,
  case_id           INTEGER NOT NULL REFERENCES cases (id),
  model             TEXT NOT NULL,
  outcome           TEXT NOT NULL CHECK (outcome IN ('ok', 'rejected', 'failed')),
  latency_ms        INTEGER NOT NULL,
  prompt_tokens     INTEGER,
  completion_tokens INTEGER,
  created_at        TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
