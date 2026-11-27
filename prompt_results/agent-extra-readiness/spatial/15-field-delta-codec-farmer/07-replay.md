# Stage 7 — Replay

## Question

Stop and replay a seeded season from the persisted record; do rasters and final state hash match the uninterrupted run?

## Intended contract (docs)

`lat.md/cli-and-operations.md#Replay and reporting:19-23` says `openReplayCursor`/`stepCursor` walk snapshots and `diffFrames` shows changes. `lat.md/persistence-formats.md#Grid snapshots:31-35` says `readLatestGridSnapshots` restores the newest grid record. `lat.md/spatial-realism.md#Grid snapshots:25-29` says replay restores rasters exactly. The prompt asks for a stop-and-replay from the persisted record with raster and checksum comparison.

## What works

- State replay exists and is deterministic at the state level: `src/farmbench/runner/replay-cursor.ts#openReplayCursor:…` plus `farmbench replay <dir>` (`src/farmbench/cli/commands/replay.ts:8,28`) diff persisted state frames (cash, NAV, postings, events, notices, lots, work orders).
- The manual/test-only grid restore works: probe `p15-persist.ts` loaded the newest grid records via `store.readLatestGridSnapshots`, passed them to `createSession(..., {gridSnapshots: loaded})`, and got `restoredWorldSize: 1`, `checksumsEqual: true`. `restoreFieldGrid` also rejects a checksum mismatch (`tests/unit/engine/grid-tick-wiring.test.ts:408-413`).

## What is broken or missing for an AI agent

- **Replay never touches grid records.** `grep` over `src/farmbench/cli/commands/replay.ts` and `src/farmbench/runner/replay-cursor.ts` finds **no** `gridSnapshot`/`restoreFieldGrid` reference. `openReplayCursor` diffs `state_snapshot` rows only. So "compare rasters after replay" is not an operation the shipped replay surface can perform.
- **No production caller reads persisted grid records back.** `readLatestGridSnapshots` is only called by `tests/unit/persistence/run-store.test.ts:440`; `createSession`'s `gridSnapshots` option (`dispatcher.ts:235,383-385`) is supplied only by tests. The write side (stage 5) is live; the read side is not.
- **The CLI 365-day run persists nothing to replay.** Probe: after `bun run farmbench run --seed 1 --ruleset realism_v1 --cellM 5` (1460 steps, `finalHash 07681afc…`), `find /tmp/opencode/probe-spatial-15 -type f` listed only the probe scripts — no `run.sqlite`, no archive. `src/farmbench/cli/commands/run.ts` contains no `openRunStore`/`archive`/`persist` call, matching `README.md:33` ("the current no-op `run` CLI command does not create a scored run archive"). There is no public "run, stop, replay" loop for grids.
- Even if a session were restored, the only restore implementation is `restoreFieldGrid` over **full rasters**, not `decodeFieldDelta` over the documented `grid-chunk-delta-v1`; so a replayed raster would not exercise the codec under audit.
- The uninterrupted run's `finalHash` is a state hash only; it does not bind grid rasters into replay comparison (`src/farmbench/engine/spatial/io.ts#snapshotGrid:71-75` checksum lives in the grid record, not in `finalHash`).

## Fix

1. Add a production replay seam: `openReplayCursor`/`createSession` should accept `store.readLatestGridSnapshots(runId)` and restore grids into a session world before stepping frames; expose a `farmbench replay --grids <dir>` mode that prints raster checksums per frame and compares them to the uninterrupted run's grid checksums.
2. Bind grid checksums into the run's final evidence/state hash so a raster mismatch fails replay verification rather than being invisible.
3. Have `farmbench run` (or a dedicated `play`/`season` path) persist a resumable run archive by default for realism runs, then add a `--seed 1` stop-at-tick-N → resume test asserting raster checksums and final `stateHash` equality.

## Evidence citations

`src/farmbench/cli/commands/replay.ts:8,28`; `src/farmbench/runner/replay-cursor.ts#openReplayCursor`; `src/farmbench/persistence/grid-snapshots.ts#readLatestGridSnapshots:36-73`; `src/farmbench/persistence/run-store.ts:172,569-571`; `src/farmbench/runner/dispatcher.ts:235,382-385`; `tests/unit/persistence/run-store.test.ts:440`; probe `p15-persist.ts` (`persistedReadRestore`), 365-day realism run + empty data dir; `lat.md/cli-and-operations.md#Replay and reporting:19-23`; `lat.md/spatial-realism.md#Grid snapshots:25-29`.
