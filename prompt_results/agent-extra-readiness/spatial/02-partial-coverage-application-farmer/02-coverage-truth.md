# Stage 2 — Coverage truth

Question: does rasterizing a half-field pass mark only worked cells, and is that mask carried into the application?

## Source-verified mask path

`src/farmbench/engine/spatial/coverage.ts#rasterizePasses:30-64` writes 1 into mask cells covered by strip intervals, returns newly worked cells, and marks each touched chunk dirty; `#fullCoverPasses:71-89` derives one-way passes; `#workedFraction:92-99` counts worked cells.

`src/farmbench/engine/scheduler/work-orders.ts#coverageGridForOrder:801-802` builds a grid via `createGridRef` and returns null above `WORK_ORDER_MASK_CELL_CAP = 100_000` (`:762`). `advanceWorkOrder` calls `rasterizeOrderCoverage` at `:1006-1011`, cross-checks `workedFraction(mask) * order.acres` against acres-exact `doneAcres` at `:1014-1023`, encodes runs at `:1024`, and falls back to permille bands above `WORK_ORDER_MASK_RUN_CAP` (`:1025-1029`).

## Runtime probe [runtime-probed]

`pure.ts`: `workedFraction([1,1,0,0]) = 0.5`; a full mask returns 1. The half-field mask measure is correct.

## What works / what is broken

The mask is computed and stored as `coverage.doneRuns` with acres-exact progress. It is **not** passed to the application helpers: `crop-zone-commit.ts:526-557` derives a `workedFraction` number from `zoneWorkedFraction(order, zoneId)` and passes it into `applyFertilizerToZones`/`applyManureToZones` as a scalar cap, not as a per-cell mask. `grid-tick.ts#applyGridTickToState:911-915` marks all chunks dirty when an order progressed this tick, but has no mask input, so clean/unworked cells receive the same per-cell weather tick as worked ones.

## Fix

Thread the rasterized `mask` from `advanceWorkOrder` through `applyZoneDECommit` into `applyGridTickToState`; use it to restrict nutrient deposits and quality rollups to worked cells and to mark only touched chunks dirty. Keep the permille fallback for >100k-cell orders but record the degradation notice (already emitted at `work-orders.ts:768-781`).
