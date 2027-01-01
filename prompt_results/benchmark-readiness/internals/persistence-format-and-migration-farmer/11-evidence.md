# Stage 11 — Evidence

## What was run

- Temp-directory probe `/tmp/persistence-probe.ts` (cleaned up after):
  - atomic replace + exclusive collision (`{"v":2}`, `true`/`false`, file remains)
  - run-directory safe encoding + lock contention + force release
  - persisted JSON rejection codes: all `INVALID_PERSISTED_DATA`
  - `MIGRATIONS` count 13 / latest 13
  - read-only missing DB: error, no file created
  - future schema 999 refused; legacy v1 read-only refused
- Focused unit suites:
  - `persisted-json-boundaries`, `run-directory`, `migration-verification`, `snapshot-watermark`, `run-store` → **40 pass / 6 fail** (all 6 in `run-store.test.ts`: 4 migration `user_version` 12-vs-13, opening mark mismatch, process-kill output).
  - `archive`, `verify-bundle`, `run-manager`, `run-manifest`, `integrity`, `transcript-evidence`, `phase-journal-replay` → **41 pass / 0 fail**.

## Broken or missing

- The 6 `run-store.test.ts` failures above are the only failing persistence tests found; 4 are stale v12 assertions from the v13 migration, 2 need triage (opening mark, process-kill).
- Grid-snapshot rejection/restore was exercised through `run-store.test.ts` (grid restore test passed); no standalone corrupted-grid probe was run.

## Fix

- Update the v12 assertions to `latestSchemaVersion()`/13; triage and fix the opening-mark and process-kill failures (see findings M2/M3).
