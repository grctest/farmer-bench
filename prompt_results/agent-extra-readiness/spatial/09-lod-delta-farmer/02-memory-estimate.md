# 2 — Memory estimate

`estimateGridMB` is correct, bounded, and live in grid allocation via `gridMemoryMBForEstimate`.

- `[SOURCE]` `src/farmbench/engine/spatial/parallel/lod.ts:31-44`: `LAYER_BYTES = 4`, `estimateGridMB(cells, layers) = cells × layers × 4 / 1,048,576`, with safe-integer guards. `DEFAULT_MAX_GRID_MB = 256` (`:34`).
- `[PROBE]` `estimateGridMB(1_000_000, GRID_ESTIMATE_LAYERS) = 102.996826171875 MB`; `GRID_ESTIMATE_LAYERS = LAYER_NAMES.length(18) + QUALITY_CHANNELS.length(6) + 3 = 27`, matching `lat.md/spatial-internals.md#Level of detail:37`'s "18 SoA + 6 accumulators + 3 arrays" with a concrete 27 rather than the stale "12 layers" used in older bench docs.
- `[SOURCE]` Live callers: `grid-tick.ts#ensureFieldGrid:392-397` calls `decideLOD({base1mCells, layers: GRID_ESTIMATE_LAYERS, requestedCellM, maxGridMB})`; `#gridMemoryMBForEstimate:1038-1044` calls `estimateGridMB` for a not-yet-allocated grid and uses exact `gridMemoryBytes(field)` once allocated; `ensureFieldGrid:404-406` re-checks an existing entry against the cap.
- `[PROBE]` The seeded realism field's 161,800 cells estimate to ≈16.7 MB at 1 m — below cap, so no downgrade.

**Works:** projection is arithmetically correct and bounds real allocation (`allocFieldGrid:409`). **Broken for an agent:** the estimate/layer count is not published in observation or in `get_grid_status`. **Fix:** include `{estMB, maxGridMB, layers}` in the LOD observation block added in stage 1.
