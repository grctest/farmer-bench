# Stage 3 — Legacy-store probe

Do forward migrations run to the latest version before any snapshot is read?

**What works (`source-verified`).** `run-store.ts#migrate` (`:808-843`) reads the current version, rejects `version > latestVersion` (`:811-815`), then applies each missing migration in order. v3 backfills normalized records (`:819-823`), v5 adds `state_hash`/watermarks and backfills state hashes (`:824-829`), v8 backfills opening states (`:830-835`), v10 adds row hashes and dedup indexes (`:836-840`, else branch). Each migration runs in its own `db.transaction` with `PRAGMA user_version` set last. `lat.md/persistence-formats.md#Migrations module` matches.

**What is broken/missing (`source-verified`).** The v10 branch does not backfill `row_hash` columns, so pre-v10 rows migrated forward carry NULL digests (F2 here; postcommit F1).

**Fix.** Add `backfillRowHashes(db)` to the v10 branch beside `backfillStateHashes`. See F2 in `findings-and-fixes.md`.
