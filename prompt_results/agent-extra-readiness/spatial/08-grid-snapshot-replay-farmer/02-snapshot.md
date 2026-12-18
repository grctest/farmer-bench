# Stage 2 — Snapshot

**Question:** drive `snapshotFieldGrid`; does it produce a checksummed record for the field's live
grid world?

**Contract from docs.** `lat.md/spatial-realism.md#Grid snapshots` (`:39-45`) says
`snapshotFieldGrid` and `restoreFieldGrid` round-trip a field with an FNV checksum plus a required
`checksumV2`, and that snapshots are bound to phase commits in `lat.md/persistence#Run store`.
`lat.md/spatial-internals.md#Grid IO` (`:71-79`) defines the version-1 record and its checksums.

## What works (source-verified)

- `src/farmbench/engine/spatial/grid-tick.ts#snapshotFieldGrid` (`:1967-1981`) resolves the live
  entry by `storeKey(seed, fieldId)` and throws `RangeError` when no live grid exists — it cannot
  silently snapshot an empty world. It calls `src/farmbench/engine/spatial/io.ts#snapshotGrid`
  (`:80-119`), which copies every `LAYER_NAMES` raster, `tickWeight`, `tickWeightThermal`, all
  `QUALITY_CHANNELS` `runningDayQ` accumulators, `qDay` and `dirtyBits`.
- Two checksums are produced: `checksum` via
  `src/farmbench/engine/spatial/grid.ts#hashCells` (FNV-1a over little-endian Float32 rasters,
  `lat.md/spatial-internals.md#Cell addressing and hashing`) and `checksumV2` via
  `io.ts#gridSnapshotChecksumV2` (`:64-77`, FNV-1a folding every persisted array's length and
  float64 bytes). The extended record adds `thermalUnweighted`, `thermalCount` and
  `lastNightClosed` (`grid-tick.ts:1975-1980`), so a restored run keeps the exact zero-GDD Night
  fallback documented in `lat.md/spatial-realism.md#Grid snapshots`.
- **Live caller chain to a real commit:**
  `src/farmbench/runner/dispatcher.ts#invokeToolCore` handles `end_phase` →
  `src/farmbench/runner/phase-advance.ts#advanceSessionPhase` (`:109-175`) calls
  `commitSessionPhase` (`:162-174`) → `src/farmbench/runner/session-commit.ts#commitSessionPhase`
  (`:77-110`) passes the callback `() => snapshotSessionGrid(session)` to `store.commitPhase`
  (`:87-96`) → `snapshotSessionGrid` (`:21-36`) iterates `session.gridWorld.store.values()` and
  calls `snapshotFieldGrid` per entry (`:28`). The same helper is used by the AI-mode season
  settlement at `src/farmbench/season/attempt.ts:739-743,799-803` (`writeSnapshot(..., snapshotSessionGrid(session))`).
  So `snapshotFieldGrid` **does** run during a real 365-day session commit, not only in tests.
- Cadence is fixed by the phase clock: `lat.md/simulation.md#Phase clock` (`:9-15`) and
  `lat.md/simulation.md#Absolute day and horizons` (`TICKS_PER_CROP_YEAR = 1460`); grid snapshots
  are taken on every phase by default (`snapshotMode = 'phase'`,
  `src/farmbench/persistence/run-store.ts:308`; `commitPhaseImpl:1292-1299`).

## What is broken or missing for the agent

1. **Capture is implicit, not a tool.** There is no `take_grid_snapshot` / `snapshot_field`
   dispatchable tool (`src/farmbench/tools/registry/grid.ts` exposes only `get_grid_status`). The
   agent cannot choose a mid-season moment except by ending a phase; the docs describe a
   "takes a grid snapshot mid-season" persona step that has no direct tool analogue.
2. **The opening snapshot has no grid rows.** `src/farmbench/persistence/run-store.ts:360` writes
   the opening state via `writeSnapshotImpl` with no grid callback, before `createSession` has
   allocated any `gridWorld` entry (`dispatcher.ts#createSession :431`). This is consistent with
   the doc's "a run with no grid rows returns an empty array", but it means the tick-0 snapshot
   cannot be a replay source for rasters.
3. **Dedup can suppress a grid write.** `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl`
   (`:77-82`) returns an existing snapshot id when `(run_id, tick, state_hash)` already matches,
   *before* the `persistGridSnapshots` call at `:103-105`. A retry that re-commits the same state
   hash but a changed raster world would reuse a row without grid rows. Grid rasters live in
   `GridWorld` outside `FarmState`, so a raster-only change is not guaranteed to move `state_hash`.
4. Runtime under `--seed 1` was **not re-probed** (operator constraint); source evidence only.

## Fix

- Expose a guarded read/write tool `snapshot_field_grid` that calls `snapshotSessionGrid` for a
  named field and returns its snapshot id + checksums, so "mid-season snapshot" is an agent
  action rather than a hidden side effect.
- In `writeSnapshotImpl`, move grid persistence ahead of the dedup early return, or key dedup on
  a digest that includes the grid world checksum (`gridLiveChecksum`) so raster-only changes
  cannot reuse a gridless row.

## Evidence

source-verified; committed-artifact supports cadence (`lat.md/simulation.md`); runtime-probed: none.
