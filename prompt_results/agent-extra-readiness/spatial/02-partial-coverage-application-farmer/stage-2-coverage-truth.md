# Stage 2 — Coverage truth

Question: does rasterizing a half-field pass mark only worked cells, and is that mask carried into the application rather than discarded?

## What works

- `rasterizePasses` (`src/farmbench/engine/spatial/coverage.ts#rasterizePasses`) writes 1 only for cells inside each pass rectangle, marks those chunks dirty and returns newly worked cells; `add=false` skips already-worked cells so a second pass does not double count.
- `rasterizeOrderCoverage` is recomputed from total zone progress on every advance, with per-zone column slices (`work-orders.ts#coverageColumnSlices`), so committed cells are not double-counted.
- `workedFraction` (`coverage.ts#workedFraction`) is the share of worked cells, and the mask is cross-checked against acres-exact `doneAcres` within `max(4 cells, 1%)` (`work-orders.ts:1265-1279`).
- The mask is run-length encoded (`encodeMaskRuns`) up to `WORK_ORDER_MASK_RUN_CAP` (512) and stored as `doneRuns`.

## What is broken

- The mask is **not carried into the application**. `applyFertilizerToZones`/`applySprayToZones`/`applyManureToZones` (called from `crop-zone-commit.ts:1392,1424,191`) receive `workedFraction` only, computed as `order.zoneProgress[zoneId]/100` (`crop-zone-commit.ts#zoneWorkedFraction`), and apply a uniform rate to the whole zone. The raster mask's only consumers are the acre sanity check and optional dirty-chunk persistence (`persistCoverageDirtyChunks`/`coverageDirtyChunks`, `work-orders.ts:1226-1232`).
- Dirty chunks are persisted only when the caller opts in. Otherwise `applyGridTickToState` marks every chunk dirty for a field with a progressing order (`grid-tick.ts:1300-1310`), discarding the partial-coverage information for the grid tick.
- At 1 m, `coverageGridForOrder` returns `null` above `WORK_ORDER_MASK_CELL_CAP` (100,000 cells, `work-orders.ts:888,970`), which is ~24.7 acres; most fields fall back to permille bands.

## Assessment

The mask is correct where it exists, but it is a progress bookkeeping artifact, not an application input. The "half-field" is represented by a scalar fraction at application time.

Runtime behavior: **not re-probed**.
