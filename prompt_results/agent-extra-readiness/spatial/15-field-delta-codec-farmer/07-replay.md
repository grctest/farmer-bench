# Stage 7 — Replay

**Question (prompt §3.7):** stop and replay a seeded season from the persisted
record; do rasters and final `stateHash` match the uninterrupted run?

## Docs consulted

- `lat.md/cli-commands.md#Replay, timeline, and diff` — `replay` dumps metadata and
  grid-restore status; `--resume` re-simulates with `--strict` hash comparison;
  `--until-day` selects a frame.
- `lat.md/persistence-formats.md#Grid snapshots` — replay rebuilds through
  `restoreFieldGrid` + `decodeFieldDelta` and returns `gridLiveChecksum`.

## What works

- **Plain `replay` applies the field codec.** `src/farmbench/cli/commands/replay.ts#runReplay:355-389`
  calls `gridSnapshotStatus` and `restoreGridSnapshotsForReplay`, which restores
  every persisted record through `restoreFieldGrid` and applies each
  `grid-chunk-delta-v1` delta with `decodeFieldDelta`
  (`grid-snapshots.ts:242-259`). It emits `gridReplay.checksum`,
  `gridReplay.resumedChecksum` and `resumedMatches`.
- **`replay --resume` is a real re-simulation.** `cli/commands/replay.ts#runReplayResume:214-286`
  builds a session from the latest snapshot's `state` and `readLatestGridSnapshots`,
  advances phases with `invokeTool(session, 'end_phase')` until the target tick, and
  compares `resumedStateHash` against the persisted `uninterruptedStateHash`; with
  `--strict` a mismatch exits 1 (:261-286). This resolves the prior "replay is only
  restore" concern.
- `gridLiveChecksum` (`grid-tick.ts:295-314`) hashes live bytes across all fields,
  layers, weights, accumulators and `qDay` — a genuine cross-session divergence
  signal, not the cached nightly digest.
- Committed test: `tests/unit/engine/grid-tick-wiring.test.ts:799-832` runs 8 phases,
  resumes via `readLatestGridSnapshots`, asserts mid-state hash and grid checksum
  equality, then runs 8 more phases on both sessions and asserts final `stateHash`
  and `gridLiveChecksum` equality.

## What is broken or missing

- **Session/`--resume` restore never applies the persisted deltas (M2).**
  `src/farmbench/runner/dispatcher.ts#createSession:431-434` loops
  `options.gridSnapshots` and calls only `restoreFieldGrid(record, seed, gridWorld)`;
  `cli/commands/replay.ts#runReplayResume:222-232` passes the same records into
  `createSession`. `decodeFieldDelta` is invoked nowhere on these paths — only in
  `restoreGridSnapshotsForReplay` (plain replay). So a resumed session's grid is the
  full base raster, correct only because the base is complete.
- **`resumedMatches` is tautological (M3).** In `runReplay:369-388`,
  `resumedChecksum` comes from a base-only `createSession` restore and
  `gridReplay.checksum` from the base+delta replay. Because the base already holds
  the final raster, the two are equal by construction; the field cannot detect a
  broken or dropped delta. It reports equality of two base reads, not proof that the
  codec reconstructed dirty cells.
- Runtime behavior was **not re-probed** (fixed-seed dispatcher/smoke probe skipped
  per operator). All replay claims here are static/caller-chain + committed-test
  evidence.

## Fix

- In `createSession` (`runner/dispatcher.ts:431-434`) apply `record.deltas` through a
  shared helper (reuse `restoreGridSnapshotsForReplay`'s overlay loop, or extract it
  into `grid-snapshots.ts` and call from both), so `--resume` and plain replay use
  one codec path (M2).
- Make the delta load-bearing by storing dirty cells blanked in the base, then
  change `resumedMatches` to compare a delta-applied replay checksum against an
  independently computed expected checksum so it can actually fail (M3).

**Evidence label:** source-verified + committed-artifact (runtime probe skipped).
