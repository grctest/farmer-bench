# Verification

## What was verified

- Phase commit writes grid rows: `commitSessionPhase` → `commitPhase` → `writeSnapshotImpl` →
  `persistGridSnapshots`.
- `readLatestGridSnapshots` binds to the newest state snapshot, orders by `field_id`, and
  rejects a hash mismatch.
- `restoreFieldGrid` verifies checksums and restores dirty bits and thermal arrays.
- `replay --resume` advances a restored persisted session and compares the resumed state hash
  with the uninterrupted snapshot hash.
- `get_grid_status` exposes snapshot id, layer dirty chunks and live telemetry.

## What was not verified

- No SQLite commit/replay was executed: **runtime not re-probed**.
- Whether a 365-day replay of a real run yields `equal: true` was not measured.

## Queries used

- `rg "persistGridSnapshots|readLatestGridSnapshots|snapshotFieldGrid|restoreFieldGrid|encodeFieldDelta|commitSessionPhase" src/farmbench`
- `rg "restoreGridSnapshotsForReplay|assertRestoredGridChecksum|gridSnapshotDeltaStats|encodeRecordFieldDelta" src`
- `rg "encodeFieldDelta|decodeFieldDelta" src`

## Evidence summary

- source-verified: 4 findings + positive path facts
- committed-artifact: 0
- runtime-probed: 0
- historical: 0

## Fixed setup

seed 42, ruleset `realism_v1`, "standard diversified farm", 365 days.

## Enhancement pass

Re-verified against current source (read/grep only; no bash, no bun test, no harness, no lat
CLI, no dispatcher probe):

- GS-01: persistGridSnapshots (grid-snapshots.ts:40-69) still stores the full base `record`
  plus all-layer deltas; grid-tick.ts:1536-1540 still claims the base is retained only for
  clean chunks; lat.md/persistence-formats.md:55 still describes deltas only. Confirmed.
- GS-02: dispatcher.ts:399-402 still restores base rasters only; restoreGridSnapshotsForReplay
  (grid-snapshots.ts:228-267) is still reached only from replay.ts:344 (non-resume).
  Confirmed; fix improved.
- GS-03: `rg encodeFieldDelta src` still finds only grid-tick.ts:1518; persistence uses
  encodeRecordFieldDelta (grid-snapshots.ts:78). Confirmed.
- GS-04: grid.ts still registers only get_grid_status; replay remains CLI-only.
  Confirmed.
- New NEW-01 (Medium): replay --resume cannot advance. readRun returns the newest snapshot
  (run-store.ts:362-395, readLatestSnapshotImpl) and readSnapshotStates returns the same set in
  commit order (:591-617), so `snapshots.at(-1)` equals `run.state`; targetTick equals the
  restored tick (replay.ts:216, :240) and the end_phase loop (:242-248) runs zero phases.
  With --until-day the reverse-find can only return an earlier snapshot, so `equal` is false
  by construction. Source arithmetic only; runtime not re-probed.
- Also re-checked: session-commit.ts:94-103 passes `() => snapshotSessionGrid(session)`;
  snapshot-storage.ts:103-105 writes grid rows; phase-advance.ts:162/:204 call
  commitSessionPhase; readLatestGridSnapshots verifies record_hash (grid-snapshots.ts:101-113);
  get_grid_status reads db/runId rows (grid.ts:167-186); snapshotFieldGrid/restoreFieldGrid
  are at grid-tick.ts:1374/:1397.
- Material claims corrected: the resume mode "advances to the target tick" (it does not), and
  "state-hash comparison catches" a bad grid restore (stateHash hashes FarmState only -
  facade.ts:447-449 - while rasters live in session.gridWorld, dispatcher.ts:263-264).

Could not re-verify: whether a real 365-day replay reports `equal: true` - **runtime not
re-probed** (no dispatcher probe authorized).

Queries used in this pass:
`rg "encodeFieldDelta|encodeRecordFieldDelta|decodeFieldDelta|restoreGridSnapshotsForReplay" src`,
`rg "persistGridSnapshots|readLatestGridSnapshots|snapshotFieldGrid|restoreFieldGrid|commitSessionPhase" src/farmbench`,
`rg "readRun\(|readRun\(runId|function readRun" src/farmbench/persistence/run-store.ts`,
`rg "grid|interface FarmState" src/farmbench/engine/state/types.ts`,
`rg "export function stateHash|const stateHash" src/farmbench`,
plus reads of grid-snapshots.ts (full), grid-tick.ts:1360-1569, io.ts:40-159,
replay.ts:1-190,190-394, dispatcher.ts:380-419, run-store.ts:355-395,580-627,
phase-advance.ts:150-209, session-commit.ts, snapshot-storage.ts (grep), grid.ts (full),
lat.md/persistence-formats.md:40-95.

Evidence-class summary for this pass: source-verified 5 findings (4 confirmed + 1 new);
committed-artifact 0; runtime-probed 0; historical 0. One stage document (stage-07-replay.md)
was edited because its advancing claim was demonstrably wrong; other stage citations still
matched source.
