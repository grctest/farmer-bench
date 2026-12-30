# Snapshot

## Question

Drive `snapshotFieldGrid`; does it produce a checksummed record for the field's live grid world?

## Contracts (docs)

- [lat.md/spatial-realism.md#Grid snapshots](../../../../lat.md/spatial-realism.md) — `snapshotFieldGrid` / `restoreFieldGrid` round-trip a field with FNV checksum + `checksumV2`; the record extends the base `GridSnapshot` with thermal sums and sample counts.
- [lat.md/spatial-internals.md#Grid IO](../../../../lat.md/spatial-internals.md) — `GridSnapshot` holds every `LAYER_NAMES` raster, weights, `runningDayQ`, `qDay`, dirty bits and checksums.

## Live caller chain

`src/farmbench/runner/session-commit.ts#snapshotSessionGrid` (L21)
→ iterates `session.gridWorld.store.values()` and calls
`src/farmbench/engine/spatial/grid-tick.ts#snapshotFieldGrid` (L1981)
→ returned as the `gridSnapshots` thunk to `src/farmbench/runner/session-commit.ts#commitSessionPhase` (L77, L95)
→ `RunStore.commitPhase(..., gridSnapshots)` → `src/farmbench/persistence/run-store.ts#commitPhaseImpl` (~L1412) → `writeSnapshotImpl` → `src/farmbench/persistence/snapshot-storage.ts` L107 → `persistGridSnapshots`.

Second live caller: `src/farmbench/season/attempt.ts` L745/L810 calls `opened.store.writeSnapshot(..., snapshotSessionGrid(session))` to seal the terminal state.

`snapshotFieldGrid(seed, fieldId, world)` resolves the live entry from the world store and throws `RangeError('no live grid for <fieldId>')` if the field has not been ticked yet (grid is allocated during `applyGridTickToState`).

## Fixed-seed probe

`probes/probe-02-roundtrip.seed1.ts` (output `probe-02-roundtrip.seed1.out`) after three `end_phase` calls at `seed = "1"`, field `F-001`:

| Property | Value |
|---|---|
| `cells` per layer | 161,800 |
| `LAYER_NAMES` count | 18 |
| `checksum` (FNV over layers) | `203e0863` |
| `checksumV2` (over rasters, weights, accumulators, qDay, dirty bits) | `c716e28d` |
| `thermalUnweighted` / `thermalCount` present | yes (probe 01 record keys) |

`probes/probe-01-orientation.seed1.out` additionally shows the persisted record built right after a commit carries `kind: 'grid-chunk-delta-v1'` and 18 layer deltas, with all 52 chunks dirty after the first tick.

## What works

- `snapshotFieldGrid` produces a complete, JSON-safe, checksummed record for the live world, and it is called by the real commit path (not only by tests).
- The record carries the thermal arrays so Night zero-GDD fallback survives restore.

## What is broken or missing

- None for this stage. (The one edge case is that a snapshot attempt before the first grid allocation throws `RangeError`, which normal commit ordering avoids because the tick runs before commit.)
