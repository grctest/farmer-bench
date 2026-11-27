# Stage 2 — Dirty chunks

## Question

Does a tick mark the correct 2D grid chunks dirty for each layer?

## Intended contract (docs)

`lat.md/spatial-realism.md#Grid truth:15-17` says rasters hold per-cell layers advanced on a fixed grid cadence **in dirty chunks**, with `CHUNK_CELLS` geometry and `encodeFieldDelta` encoding per-field chunk deltas. `lat.md/spatial-internals.md#Cell addressing and hashing:17` says `DirtyChunks` tracks changed chunks as a bitset and `hashCells` folds chunk-ordered cells into a parity digest.

## What works

- `DirtyChunks` (`src/farmbench/engine/spatial/grid.ts:194-249`) is a bounded bitset with `mark`/`clear`/`isDirty` bounds checks; `dirtyList()` (line 240) walks chunk ids in ascending order, giving a fixed, worker-stable order. `markAll()` is called at allocation (`grid-tick.ts#ensureFieldGrid:327-328`), and night close / weather / nutrient writes mark chunks through `updateDirtyChunks` (`grid-tick.ts:385-533`).
- `--seed 1` probe (`p15-codec.ts`): a realism run (`spatial.cellM: 5`) yields `F-001` with `rows 162`, `cols 40`, `cells 6480`, `chunks 3`, `dirty [0,1,2]` after one `end_phase`. All 2D chunk ids are in range and sorted; `chunkCellRange` gives lens `[2560,2560,1360]`, i.e. the last column chunk is correctly short (40 − 64 = partial, 8-wide → 1360 cells). The 2D geometry itself is correct.
- The unit suite covers half-field burn divergence and per-cell weather determinism (`grid-tick-wiring.test.ts`, 17 pass), so the tick-side dirty signalling is exercised.

## What is broken or missing for an AI agent

- **The dirty set is per-field, not per-layer.** There is one `DirtyChunks` bitset on `GridFieldEntry` (`grid-tick.ts:125-144`), not one per `LayerName`. `encodeFieldDelta(seed, fieldId, layer, world)` (`grid-tick.ts:1000-1035`) accepts a `layer` argument but reads the *same* global `entry.dirty` at line 1008. A chunk dirtied by a water update is therefore reported dirty for `qualityN`, `pest`, etc., so a per-layer delta over-encodes clean layers and cannot express "only this layer changed".
- Because `get_grid_status` does not surface `dirtyList()` (stage 1), the agent cannot reconcile which chunks the tick marked against any delta it might build.
- No production caller ever asks for a non-default layer: `encodeFieldDelta` is only called from `tests/unit/engine/grid-tick-wiring.test.ts:430` with the default `moistureMm`, so the per-layer contract is untested.

## Fix

1. Either add per-layer dirty bitsets on `GridFieldEntry` and have `encodeFieldDelta` read `entry.dirtyByLayer[layer]`, or remove the `layer` parameter and rename the record to make clear it is a per-field/per-tick delta over the named layer only.
2. Expose `dirtyList()` through `get_grid_status` (stage 1 fix) so the agent can see the exact chunk set the encoder will consume.
3. Add a `--seed 1` probe asserting that a tick which changes only moisture leaves `dirtyList()` for a quality-only layer empty after the per-layer refactor.

## Evidence citations

`src/farmbench/engine/spatial/grid.ts#DirtyChunks:194-249` (esp. `dirtyList:240`); `src/farmbench/engine/spatial/grid-tick.ts#ensureFieldGrid:286-349`, `#GridFieldEntry:125-144`, `#encodeFieldDelta:1000-1035`, `#updateDirtyChunks:385-533`; probe `p15-codec.ts` (`grid` object: `chunks 3`, `dirty [0,1,2]`, `chunkLens [2560,2560,1360]`); `lat.md/spatial-realism.md#Grid truth:15-17`; `lat.md/spatial-internals.md#Cell addressing and hashing:13-17`.
