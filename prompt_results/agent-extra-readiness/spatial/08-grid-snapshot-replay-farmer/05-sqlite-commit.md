# Stage 5 — SQLite commit

A real `endPhase`/`commitPhase` path does write grid rows: `src/farmbench/runner/session-commit.ts#commitSessionPhase:84-117` passes `() => snapshotSessionGrid(session)` (`:102`) into `store.commitPhase`, and `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl:103-105` calls `persistGridSnapshots`. `[SOURCE]`

## `--seed 1` probe [RUNTIME]

Using `openRunStore(':memory:')`, `createRun`, then `commitPhase('b21-replay', 1, 'night', 3, ..., () => [{seed:'1', record}])`:

- `gridSnapshotStatus` → `snapshotId: 2`, `fields.length: 18` (one row per layer), first row had a defined layer and non-empty dirty chunk ids.
- `readLatestGridSnapshots` → 1 record, 18 `deltas`, hash-verified.
- A commit with an unchanged state produced no grid row (content-addressed reuse, F6); passing `clock.ticks: 99` created one.

## Verdict

PASS — this is not a test-only path. The helper chain is `commitSessionPhase → run-store.commitPhase → writeSnapshotImpl → persistGridSnapshots → encodeAllLayerDeltas → encodeRecordFieldDelta`.
