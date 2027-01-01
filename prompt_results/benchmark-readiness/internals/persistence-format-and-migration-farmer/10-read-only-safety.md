# Stage 10 — Read-only safety

## Documented contract

`lat.md/persistence.md#Run store` and `lat.md/public-api.md#Versioning` say read-only handles skip migrations and assert the current schema through `PRAGMA user_version` instead; `openRunStore` refuses a database newer than supported, and a legacy store must be migrated before read-only access; a read-only open must not create a new database file.

## What works

- `src/farmbench/persistence/run-store.ts#openRunStore` uses `new Database(path, { readonly: true })` for read-only, calls `assertCurrentSchema` (never `migrate`), and for writers calls `assertSupportedSchemaVersion` before any pragma that could rewrite the header.
- Probe (`/tmp/persistence-probe.ts`):
  - readonly open of a missing path → `unable to open database file`, and `existsSync(path)` was `false` (no file created)
  - legacy v1 opened read-only → `run store schema 1 must be migrated to 13 before read-only access`
  - future v999 opened for write → `run store schema 999 is newer than supported schema 13`
- `src/farmbench/persistence/run-manager.ts#inspectRun` opens with `{ readonly: true }` and returns a `RunStoreReader`.

## Broken or missing

- No defect found.

## Fix

- None required.
