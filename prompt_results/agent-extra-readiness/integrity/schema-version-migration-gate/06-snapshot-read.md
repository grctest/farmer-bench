# Stage 6 — Snapshot read

Question: trace loading snapshots; does every read entry point call the migration/assert gate first?

## What works

- Read-only opens run `assertCurrentSchema` before any statement is prepared, requiring the exact latest version (`run-store.ts` lines 317–318, 895–912).
- `parseSnapshotRow` re-verifies the state hash and the invariant hub on every snapshot read (`snapshot-storage.ts` lines 330–360), independent of version.
- The CLI commands open runs through `withSingleRun` → `openRunStore`, so replay/report/timeline share the gate.

## What is broken or missing

- A caller that constructs its own `Database` and calls the storage functions directly bypasses the gate (F1). Fix: make the storage entry points assert a minimum/exact schema version or take a branded migrated handle.

## Evidence

- Source-verified: `run-store.ts`; `snapshot-storage.ts`; `cli/with-single-run.ts`.
