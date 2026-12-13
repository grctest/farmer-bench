# Stage 3 - Rasterization

`src/farmbench/engine/scheduler/work-orders.ts#advanceWorkOrder` (`work-orders.ts:1148`) with `rasterizeOrderCoverage` (`:1012`) or `rasterizePolygon` (`:1255`).

## How the mask is built

- Zone column slices split the grid width deterministically (`coverageColumnSlices`, `:979-1003`); each zone's worked prefix is rasterized south-to-north up to its progress (`:1021-1044`).
- The mask is recomputed from total progress on every advance, never appended (`:1005-1011` comment), so a replay cannot double-count cells.
- `encodeMaskRuns(grid, mask)` converts the mask into merged RLE runs (`:1279`; merge helper `:1095-1118`).
- The mask-implied acres are cross-checked against acres-exact `doneAcres` within `max(4 cells, 1%)`; a disagreement logs the fallback note (`:1267-1278`).
- `doneAcres`, `zoneProgress` and `progressPct` remain the authoritative acres math on both paths (`:1300-1318`).

## What works

Rasterization is deterministic and pure, uses the same `coverage.ts` kernels as the grid, and never lets the encoded mask change settlement math - the mask is evidence, not settlement.

## What is missing

Nothing at this stage: the cap check lives in `coverageGridForOrder` before the mask allocation, and `rasterizeOrderCoverage` is only called after `grid !== null` (`:1246-1265`), so an over-cap order never allocates the mask. The cost paid is the wasted zone-slice work up to that check, which is negligible.
