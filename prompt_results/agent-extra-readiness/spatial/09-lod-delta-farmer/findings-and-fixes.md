# Findings and fixes — LOD and deltas

Verdict **READY-WITH-GAPS**: coarsening is bounded and warned and deltas are deterministic, but
a mid-run LOD change destroys raster state and one named helper is test-only.

## F1 [Medium] A changed LOD decision re-allocates the field and loses raster state

- **Where:** `src/farmbench/engine/spatial/grid-tick.ts#gridEntryFor` (:700-728): if the existing entry's `cellM`/cells/memory check fails it calls `allocFieldGrid` + `seedSoils`; `src/farmbench/engine/spatial/layers.ts#resampleFieldGridToCellM` (:344) has no caller in `src/` or `scripts/`.
- **Why:** the documented coarsening path is resample-based, but the live path discards accumulated moisture, nutrients and quality when the decision changes.
- **Fix:** resample the existing field via `resampleFieldGridToCellM`, carrying accumulators and dirty bits; test a forced re-decision.
- **Evidence:** source-verified.

## F2 [Medium] `computeDirtyChunks` has no live caller

- **Where:** `src/farmbench/engine/spatial/parallel/snapshot-delta.ts:14`; only `tests/unit/parallel-determinism.test.ts:91` uses it.
- **Why:** a published dirty-chunk authority that the live path does not use (`DirtyChunks` is the live authority), so the two can drift.
- **Fix:** use it in the delta path or delete it.
- **Evidence:** source-verified (grep).

## F3 [Low] `lodWarned` is dead state

- **Where:** `grid-tick.ts:172,729,1544,1922` - set and restored but never read.
- **Fix:** use it in the notice guard or remove it.
- **Evidence:** source-verified.

## F4 [Low] Memory estimate omits per-chunk and cache overhead

- **Where:** `GRID_ESTIMATE_LAYERS` (`grid-tick.ts:118-124`), `estimateGridMB` (`lod.ts:44-50`).
- **Why:** the cap check is approximate at tight caps; at the 256 MB default the decision is 1 m either way.
- **Fix:** include dirty bits and zone cache, or document the lower bound.
- **Evidence:** source-verified.

## F5 [Low] Delta round-trip is masked by the full base rasters

- **Where:** `persistGridSnapshots` stores full layers plus deltas (`grid-snapshots.ts:40-83`); `decodeFieldDelta` overlays onto the same base (`grid-tick.ts:2060-2100`).
- **Why:** a codec bug would not be observable when the base is already exact.
- **Fix:** add a stale-base round-trip test.
- **Evidence:** source-verified.

## Verified working

- **source-verified** `decideLOD` is downgrade-only on the fixed 1→5→10 ladder and always warns when degraded (`lod.ts:91-125`; `enforceLOD` :77-88).
- **source-verified** the LOD warning is stored on the entry and published as a deduped `GRID_LOD_DOWNGRADE` notice (`grid-tick.ts:728,1541-1558`; `tools/registry/grid.ts:107-108`).
- **source-verified** delta encoding is deterministic (sorted chunks, base64 Float32, FNV checksum, no wall clock) and decoded with checksum verification (`snapshot-delta.ts`).
- **source-verified** `decodeFieldDelta` restores exact Float32 values into a copy of the base with explicit `chunkLens` geometry (`grid-tick.ts:2060-2100`).
