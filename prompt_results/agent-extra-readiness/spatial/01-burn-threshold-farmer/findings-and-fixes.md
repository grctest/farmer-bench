# Findings and fixes — burn thresholds

Verdict **READY-WITH-GAPS**: the burn math is one shared authority and is per-cell, but the
agent cannot observe per-cell state or the burn receipt, and zone cell listings are wrong.

## F1 [Medium] `get_zone_detail` lists every field cell as the requested zone

- **Where:** `src/farmbench/tools/registry/observability.ts:1310-1330` builds
  `cells = Array.from({ length: totalCells }, (_, i) => ({ cellIdx: i, zoneId }))` from the whole-field grid.
- **Why:** the real zone cell set comes from zone strips/column slices (`engine/scheduler/work-orders.ts#coverageColumnSlices`); the readout misattributes all cells to one zone, so an agent inspecting a zone sees the whole field.
- **Fix:** derive the zone's real cells (or publish `columnSlice` and per-zone `totalCells`), and paginate over that set.
- **Evidence:** source-verified.

## F2 [Medium] No per-cell nutrient/spray/qDay readout

- **Where:** the `cells` rows carry only `cellIdx`/`zoneId` (observability.ts:1319-1324); the burn receipt (`GridBurnReceipt`, grid-tick.ts:221-237) has no reader outside `grid-tick.ts`.
- **Why:** the agent cannot see the burn it is causing, only whole-field soil; the per-cell guarantee is unobservable.
- **Fix:** add per-cell `N/P/K`, `sprayDeposit`, `damage01`, `qDay` (paginated) and the per-zone burn receipt to the zone/field status tools.
- **Evidence:** source-verified.

## F3 [Low] Threshold table prose can drift from the constants

- **Where:** `spatial-nutrients-spray-health.ts#spatialNutrientSprayThresholdTable` (:110-160).
- **Why:** rows are hand-written strings; the test only checks presence.
- **Fix:** build strings from the constants and assert them.
- **Evidence:** source-verified.

## F4 [Low] Cell-level gating is documented only in internals docs

- **Where:** `gridTickEnabled` (spatial/grid-tick.ts) requires a grid ref + zones; the fertilize/spray tool descriptions do not mention it.
- **Fix:** state it in the tool descriptions and drop the legacy `standard` branch if unreachable.
- **Evidence:** source-verified + committed-artifact (lat.md/spatial-realism.md).

## F5 [Low] No half-field parity test

- **Where:** no committed test compares a half-field high-rate pass with the whole-field scalar result at equal total rate.
- **Why:** the parity claim is documented (`lat.md/spatial-internals.md#Cell nutrient and spray health`) but not executed.
- **Fix:** add the comparison test on a fixed seed.
- **Evidence:** committed-artifact (test inventory).

## Verified working

- **source-verified** the scalar agronomy path and the grid kernel call the same `burnFactorsForSoil` (crop-nutrients.ts:284; kernels.ts:129), so the thresholds are one authority.
- **source-verified** burn is evaluated per cell from that cell's soil pools, never as a field-wide mean (kernels.ts:100-140).
- **source-verified** untouched cells keep the neutral qDay 1 at allocation (`spatial/layers.ts:189`), so zone rollups are not diluted by zeros.
- **source-verified** the threshold table has a live dashboard consumer (`_elysia/app/src/sessions/observation.ts:4279`).
