# Replay

## Question

Stop and replay a seeded season from the persisted record; do restored rasters and the final `stateHash` match the uninterrupted run?

## Contracts (docs)

- [lat.md/spatial-realism.md#Grid snapshots](../../../../lat.md/spatial-realism.md) — snapshots are bound to phase commits so "realism replay can restore rasters exactly".
- [lat.md/persistence-formats.md#Grid snapshots](../../../../lat.md/persistence-formats.md) — "Records are bound to the newest state snapshot id rather than stored independently, which is what lets `readLatestGridSnapshots` return a grid that matches the current replay frame".
- [lat.md/architecture.md#Run lifecycle](../../../../lat.md/architecture.md) / [lat.md/simulation.md#Phase clock](../../../../lat.md/simulation.md) — `endPhase` → `end_phase`, four phases per day.

## Replay entry points in the code

| Path | What it does | Grid source |
|---|---|---|
| `src/farmbench/cli/commands/replay.ts#runReplay` (no flag) | restores `restoreGridSnapshotsForReplay` (L508) and builds a session from `readLatestGridSnapshots` (L519) | newest snapshot, both sides — compares `resumedChecksum === gridReplay.checksum` (L540), which are **two restores of the same records** |
| `runReplayResume` (`--resume`) | `records = readLatestGridSnapshots` (L224) chosen **before** `resumeFrom` (L253-257); passes `{ gridSnapshots: records }` (L268); compares only `stateHash` (L295) | newest snapshot regardless of which frame is resumed |
| `runReplayProbe` (`--probe`) | resumes from `snapshots[0]` (L358) and passes `records` from newest (L365, L377); compares two replays of the same wrong start (L414) | newest snapshot attached to the tick-0 state |
| `restoreGridSnapshotsForReplay` (`grid-snapshots.ts` L228) | rebuilds the fresh world from the newest `grid_snapshot` rows and re-checks `checksumV2` | newest |

`src/farmbench/runner/dispatcher.ts#invokeTool` has **no** replay action; replay only happens by re-creating a session via `createSession(..., { gridSnapshots })` (L443-445) outside the tool loop.

## Fixed-seed probe

`probes/probe-05-replay.seed1.ts` (output `probe-05-replay.seed1.out`), `seed = "1"`, uninterrupted session advanced 3 phases to tick 4:

- Snapshots at ticks `0,1,2,3,4`; `gridRecords = 1` (the newest frame, tick 4).
- `restoreGridSnapshotsForReplay` checksum `c0730ab2` == live `c0730ab2` and `verifiedChecksums.F-001 = c716e28d`.

| Scenario | stateHash == live | gridChecksum | == live? |
|---|---|---|---|
| A. opening state (tick 0) + newest (tick 4) grid records, advance 3 phases | **true** (`23f7d9e4…`) | `2cf6d3d8` | **false** |
| B. opening state (tick 0), no grid records, advance 3 phases | true (`23f7d9e4…`) | `c0730ab2` | true |
| C. newest state (tick 4) + newest records, 0 advance | true | `c0730ab2` | true |

**Scenario A is exactly what `runReplayProbe` and `--resume --until-day` do.** Restoring tick-4 rasters into a tick-0 state and re-advancing corrupts the grid, while the compared `stateHash` is identical in every scenario because `gridWorld` is not part of `FarmState`. Scenario C confirms that resuming from the newest snapshot with zero advancement verifies nothing.

## What works

- Persisted rasters restore byte-identically for the **newest** frame (probe 4/5): `restoreGridSnapshotsForReplay` checksum equals the live world.
- Resuming at the newest snapshot reproduces live grid state exactly (scenario C and `tests/unit/engine/grid-tick-wiring.test.ts` L795-840).

## What is broken

- **F-01 (High) — wrong grid frame in cross-frame replay.** `runReplayResume` (L224) and `runReplayProbe` (L365) read the newest grid records before choosing the frame. Probe 5 shows the replay grid drifts (`2cf6d3d8` vs `c0730ab2`).
  Fix: select grid rows by the same `snapshot_id` as `resumeFrom` (add a per-snapshot read; make `readSnapshotStates`/`listSnapshots` expose the snapshot id), or pass no grid records when replaying from the tick-0 opening frame (scenario B shows deterministic re-derivation matches on seed 1).
- **F-02 (High) — verification is blind to grid divergence.** `runReplayResume` compares only `stateHash` (L295), which excludes grid rasters; `runReplay` compares two restores of the same records (L540). No live terminal grid checksum is persisted to compare against.
  Fix: persist the terminal `gridLiveChecksum` with the snapshot (e.g. a `grid_checksum` column on `state_snapshot` or a field in the newest `grid_snapshot` row), and compare the replayed checksum at `targetTick` to it; include it in `replay --probe`'s digest.
- **F-03 (Medium) — no agent dispatchable replay path.** See `01-orientation.md`.
