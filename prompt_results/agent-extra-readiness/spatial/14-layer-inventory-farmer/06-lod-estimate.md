# Stage 6 — LOD estimate

Question: is `GRID_ESTIMATE_LAYERS = LAYER_NAMES.length + QUALITY_CHANNELS.length + 3 + 2` only for the LOD estimate, not the real persisted inventory?

## What works

- **source-verified** `GRID_ESTIMATE_LAYERS` (`grid-tick.ts:123-124`) is used only as the `layers` input to `decideLOD`/`enforceLOD` at allocation (`:688`) and to `estimateGridMB` in `gridMemoryMBForEstimate` (`:1841`); the actual allocation comes from `allocFieldGrid`.
- **source-verified** the components match the real field-side inventory: 18 rasters + 6 running accumulators + `tickWeight`/`tickWeightThermal`/`qDay` + the 2 entry-local thermal fallback arrays.
- **source-verified** `lat.md/spatial-internals.md#Level of detail` documents `cells × layers × 4` and the deliberate layer-count divergence ("Bench docs count logical layers differently").

## Gaps

- Dirty-bit arrays, the zone index cache and per-chunk metadata are not counted, so the estimate is a lower bound.

## Fix

- Document the estimate as a lower bound, or include the omitted overhead for tight caps.
