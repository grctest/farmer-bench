# Stage 3 — Legacy-store probe

Question: open a pre-v5 store; do forward migrations run to the latest version before any snapshot is read?

## What works

- `src/farmbench/persistence/run-store.ts#openRunStore` (writable branch) calls `assertSupportedSchemaVersion(db)` first, then sets WAL/synchronous, then `migrate(db)` before constructing the handle (source-verified, lines 303–340).
- `migrate` calls `assertMigrationSequence()`, reads the version and applies every migration with `version > current` in order, each in its own transaction that also sets `PRAGMA user_version = index + 1` (lines 842–890).
- Special versions run their backfills inside the same transaction (v3 normalized records, v5 state hashes, v8 opening states, v10 row hashes), so a read can never see half-migrated rows.
- `assertMigrationSequence` requires `version === index + 1`, so the array index and recorded version cannot diverge (`migrations.ts` lines 211–223, also called at module load).

## What is broken or missing

- Nothing on the writable path.

## Evidence

- Source-verified: `run-store.ts` lines 284–340, 840–890; `migrations.ts` lines 1–223.
