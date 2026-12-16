# Stage 4 — Rasterization

Question: does the mask cover exactly the worked prefix and recompute rather than append on each advance?

## What works

- **source-verified** `work-orders.ts#rasterizeOrderCoverage` (:1018) allocates a fresh
  `Float32Array(grid.cells)` mask on every call, splits zone columns with
  `coverageColumnSlices` (contiguous, no shared columns), and for each zone calls
  `spatial/coverage.ts#rasterizePasses` with one `cellM`-wide pass per column up to that zone's
  `progressM`. Because the mask is rebuilt from total progress, committed cells cannot be
  double-counted.
- **source-verified** `advanceWorkOrder` (:1146) re-derives `doneRuns` from the mask via
  `encodeMaskRuns`, keeps `doneAcres` acres-exact, and cross-checks mask-implied acres within
  `max(4 cells, 1%)` before accepting.
- **source-verified** `rasterizePasses` (coverage.ts:31) maps metres to rows/columns by
  `floor`/`ceil` and marks dirty chunks per cell.

## Gaps

- **Geometry is synthesized, not real.** The live advance path calls
  `coverageGridForOrder(order)` with no geometry (work-orders.ts:1296-1300), which builds a
  square field from `sqrt(acres)` (:930-980). `coverageGeometryFromFieldEnabledFor` and
  `polygonCoverageMaskingEnabledFor` (`run-config.ts:314,320`) have no live caller, so the true
  field width/length and the polygon rasterizer are never used in normal runs.

## Fix

- In `scheduler/index.ts` where the order's field is in hand, call
  `coverageGridForOrder(order, { widthM: field.widthM, lengthM: field.lengthM })` (and pass
  `coverageOptions` from run config) so zone strips map to the real field.
