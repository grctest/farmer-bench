# 5 — SQLite commit

A real `endPhase`/`commitPhase` path writes grid rows; the earlier "unit-test-only" suspicion is stale.

- `[SOURCE]` Live chain: `runner/session-commit.ts#commitSessionPhase:84-117` calls `session.persistence.store.commitPhase(..., () => snapshotSessionGrid(session))`; `persistence/run-store.ts#commitPhase:491-514` → `commitPhaseImpl:1138-1165` → `writeSnapshotImpl` (`snapshot-storage.ts:62-107`) → `persistGridSnapshots` (`grid-snapshots.ts:35-64`), which inserts `grid_snapshot(snapshot_id, run_id, field_id, seed, record_json, record_hash)` inside one transaction.
- `[PROBE]` Direct store probe with a seed-1 realism world: `store.commitPhase('grid-run', 2, 'afternoon', 1, {tick:1}, advancedState, undefined, () => records)` → `{dayLogId:1, snapshotId:2, transcriptId:null}`; `readLatestGridSnapshots` → 1 record; `getGridStatus` → `snapshotId:2`, 18 layer rows, first layer `compaction01` with sorted dirty chunk ids. A second commit reusing an identical state row kept grid rows at 1 (content-addressed reuse, no duplicate write).
- `[SOURCE]` `lat.md/persistence-formats.md#Grid snapshots:51-55` says records are bound to the newest `state_snapshot` id; the probe confirms the binding (status snapshot id 2) and that reuse of a state row skips re-persistence — expected, not a defect.

**Works:** grid truth is committed in the same transaction as state, transcript, and day log. **Broken for an agent:** `commitSessionPhase` is internal to the runner; no tool triggers or confirms a grid commit. **Fix:** return `snapshotId` and grid row count in the tool envelope for `end_phase`, or add a `get_grid_status` field showing the committed snapshot id alongside the current tick.
