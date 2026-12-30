# Snapshot read

## Scope

Trace loading snapshots; does every read entry point call the migration/assert
gate first?

## What works

- Every snapshot read starts from a `RunStore` produced by `openRunStore`, which
  has already run `assertSupportedSchemaVersion` + `migrate` (writable) or
  `assertCurrentSchema` (read-only). The facade-only callers
  (`readRun`, `readLatestSnapshot`, `readSnapshotStates`, `listSnapshots`,
  `scoreRunAtStop`) all route through the same handle.
- `readSnapshotImpl` / `readLatestSnapshotImpl` (`snapshot-storage.ts:387-410`)
  call `parseSnapshotRow` (`snapshot-storage.ts:356`), which:
  1. `parsePersistedState` (structural validation),
  2. verifies the stored `state_hash` (rejects missing/mismatched with
     `STATE_HASH_MISMATCH`),
  3. runs `assertStateInvariants` (`snapshot-storage.ts:378`), which enforces
     `state.schemaVersion === 1` via the `schema` domain check
     (`src/farmbench/engine/state/invariants.ts:136`) and `assertSummaryInvariants`
     (`invariants.ts:283`).
- A persisted state with a future `schemaVersion` (e.g. 2) is rejected on read
  before it can settle.

## What is broken or missing

- **Gate is at open only, not per read/commit (F-04, low).**
  `readSnapshotImpl`/`readLatestSnapshotImpl`/`writeSnapshotImpl`/`commitPhaseImpl`
  do *not* re-call `assertCurrentSchema` or `readSchemaVersion` before touching
  rows. This is safe today because `snapshot-storage` is imported only by
  `run-store.ts` and `openRunStore` is the sole opener. However, `RunStoreReader`
  exposes the raw `db`, so a caller that already holds a read handle can issue
  arbitrary SQL against a store (no new store can be opened at the wrong
  version, though). The contract wording "every read entry point calls the gate
  first" is satisfied by the single gateway, not by a per-call assertion.

## Evidence

- `source-verified`: `snapshot-storage.ts:356-410`, `run-store.ts:336-352`,
  `invariants.ts:136` & `256`.
- `runtime-probed` (Probe A): writing a snapshot with `schemaVersion: 2` and
  then reading it throws `state schemaVersion must be 1`.
- `runtime-probed` (Probe A): read-only open of an unmigrated v4 store throws
  `run store schema 4 must be migrated to 11 before read-only access`.

## Fix

- Optional defence-in-depth: add a module-private `assertSchemaAtLeastLatest(db)`
  call at the top of `readSnapshotImpl`/`writeSnapshotImpl`, or make the
  `snapshot-storage` read/write helpers non-exported from the public barrel so
  the open-time gate remains the only path. Document the open-time gate as the
  contract if the current design is intentional.

