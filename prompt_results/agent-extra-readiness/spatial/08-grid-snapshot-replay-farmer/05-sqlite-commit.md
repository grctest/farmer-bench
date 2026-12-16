# Stage 5 — SQLite commit

Question: does a real `endPhase` commit write grid rows, not just a unit test?

## What works

- **source-verified** `runner/phase-advance.ts#advanceSessionPhase` calls
  `runner/session-commit.ts#commitSessionPhase` after each phase; that calls
  `session.persistence.store.commitPhase(..., () => snapshotSessionGrid(session))`
  (session-commit.ts:95-120), and `RunStore.commitPhase` forwards the supplier to
  `writeSnapshot` (`persistence/run-store.ts:1286-1300`), which calls
  `persistGridSnapshots(db, runId, snapshotId, gridSnapshots)` when non-empty
  (`persistence/snapshot-storage.ts:104-105`).
- **source-verified** `persistGridSnapshots` inserts `(snapshot_id, run_id, field_id, seed, record_json, record_hash)` rows with a prepared statement in a `finally`-finalized block.

## Gaps

- The grid rows are skipped entirely when the session's grid world is empty (`gridSnapshots.length > 0` guard), so a snapshot can exist with no grid rows (see stage 6).

## Fix

- None required if readers fall back to the newest snapshot that has grid rows.
