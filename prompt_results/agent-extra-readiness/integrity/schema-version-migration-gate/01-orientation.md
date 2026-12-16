# Stage 1 — Orientation

Question: does the agent see the store's current schema version and the latest supported version?

## What works

- The store handle exposes `readSchemaVersion()` (the persisted `PRAGMA user_version`) and `expectedSchemaVersion()` (`MIGRATIONS.at(-1)?.version ?? 0`) (`src/farmbench/persistence/run-store.ts` lines 823–832) (source-verified).
- `lat.md/public-api.md#Versioning` documents that `openRunStore` refuses a database newer than the supported version and that a legacy store must be migrated before read-only access.

## What is broken or missing

- The observation does not publish either version for a live run; only the store API does. Minor for an agent, important for an operator.

## Evidence

- Source-verified: `run-store.ts` lines 823–832.
