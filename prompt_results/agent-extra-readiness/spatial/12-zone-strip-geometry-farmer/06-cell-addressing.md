# Stage 6 — Cell addressing

Question: verify strip row/column ranges index the correct `row * cols + col` cells and the layer hash covers them.

## What the source shows

- The strip walk indexes `row * entry.field.grid.cols + col` for `row in [startRow, startRow+rows)`, `col in [startCol, startCol+cols)` (`src/farmbench/engine/spatial/grid-tick.ts:992-1000`), matching the `cellOfRowCol` convention in `lat.md/spatial-internals.md#Cell addressing and hashing` and `src/farmbench/engine/spatial/grid.ts`.
- `zoneMean` uses the same `row * field.grid.cols + col` addressing with bounds guards (`src/farmbench/engine/spatial/layers.ts:197-207`), so close and read agree.
- `hashCells` (`src/farmbench/engine/spatial/grid.ts:295`) hashes **whole rasters** in chunk order; `refreshChecksum` calls it over all layers at Night (`src/farmbench/engine/spatial/grid-tick.ts:523-530`). There is no strip-indexed hash: strip cells are covered as part of the whole, so a changed strip cell changes the checksum, but a wrong strip assignment would not be detected by the hash (the raster is unchanged).

## Verdict

**PASS for addressing consistency** (close and rollup agree, bounds-guarded). **Partial for auditability:** the checksum proves raster integrity, not strip mapping; only comparing `qDayByZone` against an independently computed zone mask would catch a mis-mapped strip.
