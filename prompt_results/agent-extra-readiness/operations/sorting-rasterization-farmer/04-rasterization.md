# 4. Rasterization — recomputed worked prefix

**Verdict: PASS (runtime-probed).**

## Contract / docs

`lat.md/scheduler.md#Coverage and zones` — `rasterizeOrderCoverage` recomputes the worked mask from total zone progress on every advance rather than appending; committed cells are never double-counted.

## Evidence

- **source-verified** — `src/farmbench/engine/scheduler/work-orders.ts#rasterizeOrderCoverage:835-869` builds a `Float32Array` mask per grid, uses `coverageColumnSlices` so each zone works its own columns, and calls `rasterizePasses` for the worked prefix; `encodeMaskRuns:872-903` merges vertically adjacent rows with identical spans.
- **runtime-probed** — 100-acre order at `cellM=5` produced a 128×128 / 16,384-cell grid; 12 uniform-progress zones rasterized to 12 encoded runs (`WORK_ORDER_MASK_RUN_CAP = 512`).

## What works

The mask is a deterministic function of total progress; a recomputed raster cannot append duplicate cells.

## What is broken / missing

No rasterization defect for this lens.

## Fix

None for this stage.
