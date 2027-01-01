# Stage 6 — Migrations

## Documented contract

`lat.md/persistence-formats.md#Migrations module` says `MIGRATIONS` is an ordered forward-only table (the array index is the schema version recorded in `PRAGMA user_version`), `latestSchemaVersion` is the supported ceiling, `openRunStore` migrates a legacy store and refuses a newer version, and legacy snapshots are blessed only by the version-pinned invariant set (`assertLegacyInvariants`).

## What works

- `src/farmbench/persistence/migrations.ts#MIGRATIONS` is contiguous (`assertMigrationSequence` runs at module load and in `migrate`); `latestSchemaVersion()` returns the last entry.
- `src/farmbench/persistence/run-store.ts#openRunStore`: writers call `assertSupportedSchemaVersion` before any pragma mutation, then WAL + `synchronous = FULL` + `migrate`; readonly opens assert the current schema and skip migration.
- Probe (`/tmp/persistence-probe.ts`):
  - `MIGRATIONS` count 13, `latestSchemaVersion()` 13, last version 13
  - future schema 999 → `run store schema 999 is newer than supported schema 13`
  - legacy schema 1 opened readonly → `run store schema 1 must be migrated to 13 before read-only access`

## Broken or missing

- **Medium — documentation and tests are pinned to schema v12.** `MIGRATIONS` now has 13 entries (v13 adds `ALTER TABLE transcript_entry ADD COLUMN result_json`), but `lat.md/persistence-formats.md#Migrations module` and `lat.md/persistence.md#Run store` describe “v1 to v12” and four `tests/unit/persistence/run-store.test.ts` migration tests assert `user_version === 12`, failing with “Expected: 12, Received: 13”.
- The `assertLegacyInvariants` invariant set is documented as pinning only version 1; nothing here contradicts that.

## Fix

- Update `lat.md/persistence-formats.md` and `lat.md/persistence.md` to state v1–v13 (adding v13 `transcript_entry.result_json`), and change `tests/unit/persistence/run-store.test.ts` to assert `latestSchemaVersion()` (or 13) instead of a hard-coded 12 so future migrations do not break the tests.
