# Stage 5 — SQLite commit

Question: find the live caller of `persistGridSnapshots`; does a real `endPhase` commit write grid rows, not just a unit test?

## Live chain

1. `endPhase` (`src/farmbench/engine/facade.ts#endPhase`) runs the tick and returns the advanced state.
2. The runner commits the phase: `commitSessionPhase` (`src/farmbench/runner/session-commit.ts#commitSessionPhase`) calls `session.persistence.store.commitPhase(runId, day, phase, tick, payload, state, slice, () => snapshotSessionGrid(session))`.
3. `RunStore.commitPhase` → `writeSnapshot` (`src/farmbench/persistence/run-store.ts:491-496`) → `writeSnapshotImpl` with the lazy grid callback (`:1190-1202`).
4. `writeSnapshotImpl` (`src/farmbench/persistence/snapshot-storage.ts:66-110`) calls `persistGridSnapshots(db, runId, snapshotId, gridSnapshots)` when records are non-empty (`:103-105`).
5. `persistGridSnapshots` (`src/farmbench/persistence/grid-snapshots.ts:40-70`) encodes every layer's dirty-chunk delta, canonicalizes the record, and inserts `(snapshot_id, run_id, field_id, seed, record_json, record_hash)` into `grid_snapshot`.

The table exists from migration v9 (`lat.md/persistence-formats.md#Migrations module`), and `pruneSnapshots` deletes dependent grid rows with their snapshot.

## What is missing

- If the grid world is empty (no field ticked yet), no rows are written; replay then has no grid for that snapshot (stage 6).
- The stored JSON keeps full base rasters plus deltas (the record is `{...record, kind, deltas}`), so the row is larger than the delta alone.

## Assessment

The SQLite write is on the live phase-commit path, not just a unit test. Correct by inspection; not probed.

Runtime behavior: **not re-probed**.
