CREATE TABLE IF NOT EXISTS scores (
  tag TEXT PRIMARY KEY NOT NULL CHECK(length(tag) BETWEEN 1 AND 4 AND tag NOT GLOB '*[^A-Z]*'),
  owner_hash TEXT NOT NULL,
  score INTEGER NOT NULL CHECK(score > 0),
  hero TEXT NOT NULL,
  level TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS scores_rank ON scores(score DESC, tag ASC);
