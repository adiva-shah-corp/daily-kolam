-- Daily Kolam database (Cloudflare D1). Paste into the D1 console once, or run:
--   npx wrangler d1 execute daily-kolam --remote --file=schema.sql

-- One row per player per day: their first finish of that day's kolam.
CREATE TABLE IF NOT EXISTS results (
  player  TEXT    NOT NULL,           -- random anonymous id kept in the player's browser
  day     TEXT    NOT NULL,           -- YYYY-MM-DD, the player's local date
  taps    INTEGER NOT NULL,
  secs    INTEGER NOT NULL,
  hints   INTEGER NOT NULL DEFAULT 0,
  par     INTEGER NOT NULL,
  created INTEGER NOT NULL,           -- unix ms
  PRIMARY KEY (player, day)
);
CREATE INDEX IF NOT EXISTS results_by_day ON results (day);

-- People who asked for Daily Kolam news and special editions by email.
CREATE TABLE IF NOT EXISTS subscribers (
  email   TEXT    PRIMARY KEY,
  player  TEXT,
  created INTEGER NOT NULL,
  consent TEXT    NOT NULL            -- the exact wording they agreed to
);
