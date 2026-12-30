# Future-store probe

## Scope

Open a store newer than `MIGRATIONS`' latest version; is it rejected rather than
silently accepted?

## What works

- Writable `openRunStore` calls `assertSupportedSchemaVersion(db)` (line 348)
  **before** `PRAGMA journal_mode = WAL` / `synchronous = FULL` / `migrate`. If
  `version > MIGRATIONS.at(-1).version` it throws
  `RangeError("run store schema N is newer than supported schema M")`. Because
  the check precedes any write-side pragma, the file header and sidecar files
  are untouched.
- Read-only `openRunStore` calls `assertCurrentSchema(db)` (line 344), which
  rejects both a future version (`>` latest) and an unmigrated older version
  (`<` latest).
- Both predicates read the latest supported version from the last
  `MIGRATIONS` entry, so there is a single source of truth for "supported".

## Evidence

- `runtime-probed` (Probe A): a store with `PRAGMA user_version = 999`:
  - writable open error: `run store schema 999 is newer than supported schema 11`
  - directory entries after failure: only `future.sqlite` (no `-wal`/`-shm`)
  - `fileUnchanged: true` (byte-for-byte identical before/after)
  - read-only open error: same `newer than supported schema 11` rejection
- `source-verified`: `run-store.ts:344-351`, `run-store.ts:939-957`;
  `tests/unit/persistence/migration-verification.test.ts` test
  "a future-version store is rejected before any pragma mutates it" passes.

## What is broken or missing

- Nothing for the future-version gate itself.
- Minor (not a defect): the latest-version derivation is repeated in
  `assertSupportedSchemaVersion`, `assertCurrentSchema` and
  `expectedSchemaVersion`. All three read `MIGRATIONS.at(-1)`, so they cannot
  drift, but a single `latestSchemaVersion()` helper would remove the
  duplication.

