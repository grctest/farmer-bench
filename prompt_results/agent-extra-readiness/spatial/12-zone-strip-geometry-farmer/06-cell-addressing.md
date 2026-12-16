# Stage 6 — Cell addressing

Question: do strip row/column ranges index the correct `row * cols + col` cells, and does the layer hash cover them?

## What works

- **source-verified** the zone index builder converts each strip row/col to
  `row * entry.field.grid.cols + col` (`grid-tick.ts:1300-1318`), the same linear index used by `cellIndex` (`spatial/grid.ts:93-105`).
- **source-verified** the cell list is cached on the entry keyed by the zone signature
  (`${id}:${acres}` joined), so the strip walk is paid once.
- **source-verified** `spatial/grid.ts#hashCells` hashes the named layer rasters for the whole grid (`LAYER_NAMES` at checksum/refreshChecksum, grid-tick.ts:714-720,1600-1602), so the strip-indexed values are inside the hashed rasters.

## Gaps

- The zone index cache key omits the grid dimensions, `cellM` and `fieldAcres`; if those change while the entry object and zone list survive, the cached cell indexes are stale.

## Fix

- Include `grid.rows`, `grid.cols`, `cellM` and `fieldAcres` in the zone key.
