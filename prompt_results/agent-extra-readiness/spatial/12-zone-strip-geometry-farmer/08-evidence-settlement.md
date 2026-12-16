# Stage 8 — Evidence and settlement

Question: does a fixed-seed 365-day year produce observable evidence that geometry is correct, or is it only asserted in tests?

## What works

- **source-verified** the strip geometry is observable through `get_grid_status` (row ranges, covered cells) and its downstream effects (zone means, burn receipt, qDay rollup) are persisted per Night.
- **source-verified** the geometry is deterministic: zone acreage + rows via floor/largest remainder, no RNG.
- **committed-artifact** `tests/unit/engine/grid-tick-wiring.test.ts` and `crop-zones.test.ts` (named by the prompt) exercise the wiring.

## Gaps

- **Two zone geometries.** The grid world lays zones out as full-width row strips
  (`zoneStripsForField`), while the coverage mask lays them out as column slices
  (`coverageColumnSlices`, work-orders.ts:985-1015, used by `rasterizeOrderCoverage`). A zone's
  `qDayByZone`, burn and moisture means therefore refer to different cells than its
  `zoneProgress` and commit order. There is no test that the two agree.
- Headland is the bottom rows for grid truth and the right columns for coverage.
- The zone index cache key is incomplete (stage 6).

## Fix

- Choose one canonical zone layout (row strips or column slices) and derive both the grid cell index and the coverage mask from it; add a parity test on an uneven 70/30 field.
