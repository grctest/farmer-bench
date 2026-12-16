# Stage 2 — Memory estimate

Question: driving `estimateGridMB` past `DEFAULT_MAX_GRID_MB`, is the projection correct and bounded?

## What works

- **source-verified** `lod.ts#estimateGridMB(cells, layers)` validates non-negative safe integers and returns `cells * layers * 4 / 1048576` MB (`LAYER_BYTES = 4`, `lod.ts:37-50`), matching the documented `cells × layers × 4` formula.
- **source-verified** `DEFAULT_MAX_GRID_MB = 256` (`lod.ts:40`) is the cap used by the grid allocation path (`grid-tick.ts:680`) and by `decideLOD`'s ladder walk.
- **source-verified** `GRID_ESTIMATE_LAYERS = LAYER_NAMES.length + QUALITY_CHANNELS.length + 3 + 2` (`grid-tick.ts:118-124`) counts the 18 SoA layers, 6 accumulators, weights/qDay and the two entry-local thermal arrays, so the estimate covers the real field-side allocation.

## Gaps

- Per-chunk bookkeeping (dirty-bit arrays), the zone index cache and per-entry thermal arrays are not in the estimate; at the 256 MB default the decision is 1 m either way (per the source comment), so the bound is approximate at tight caps.

## Fix

- Include dirty/zone-cache overhead in `GRID_ESTIMATE_LAYERS` or document the estimate as a lower bound.
