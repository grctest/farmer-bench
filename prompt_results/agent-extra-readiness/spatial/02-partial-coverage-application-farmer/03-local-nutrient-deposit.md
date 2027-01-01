# Local nutrient deposit

## Scope

Drive `applyFertilizerToZones` on half the field at a doubled rate; does only the worked zone gain
N/P/K and burn locally instead of a whole-field mean?

## What works

- **The zone kernel is local.** `applyFertilizerToZones`
  (`src/farmbench/engine/spatial-nutrients-spray-health.ts:528`) maps only the zones in
  `targetZoneIds`, applying `applyNutrientFlux` to those paths and returning other zones by reference.
  Probe 3 (seed-1 zone soils, 200 lb/ac on Z-01 alone, `workedFraction: 1`):

  | Zone | N before | N after |
  |---|---|---|
  | Z-01 (target) | 95.00 | 319.17 |
  | Z-02 | 95.00 | 95.00 |

- **The partial-pass cap is real at the kernel boundary.** `coverageCappedRate(rate, workedFraction)`
  returns `rate * min(1, workedFraction)`; probe 3's `workedFraction: 0.5` caps 200 → 100 lb/ac
  (Z-01 95 → 207.09), and the log records `ratePerAcre: 100`, `workedFraction: 0.5`.
- **Burn is per-zone.** The raster delta is written to the zone's cells only
  (`grid-tick.ts#applyZoneCommitDeltas` → `zoneStripsForField`), and the Night close publishes
  `gridQuality.fields[id].burn.byZone` per zone (`closeNightChunks`); the burn curve is
  `burnFactorsForSoil` shared with the scalar wrapper (`spatial-internals#Cell nutrient and spray
  health`).
- **Live path exercises it.** Probe 2's public-tool run (plant → buy spreader → `fertilise_field`
  with `zoneId: 'Z-01'`) completed via `applyZoneDECommit` and changed only Z-01 (95 → 282.7), while
  Z-02 stayed at 95 and `zoneApplicationLogs['WO-002:Z-01']` recorded the application.

## What is broken or missing

- **`workedFraction` is inert live.** `zoneWorkedFraction` reads
  `order.zoneProgress[zoneId] / 100`, but the commit only fires when the zone reaches 100, so live
  logs always show `workedFraction: 1` (probe 2). A pass that covers half of a single zone never
  commits that zone and therefore deposits nothing — there is no mid-zone partial settlement.
- **The applied rate is the booked rate, not a fraction-scaled one.** Because `workedFraction` is 1
  at live commit, a "half-field at double rate" only works by selecting a zone; within a zone the
  doubled rate is applied at full strength to every cell.
- **No burn receipt is agent-visible.** The burn summary lives in the internal
  `gridQuality` state and `get_grid_status` exposes no `burn` field (probe 1), so the farmer cannot
  confirm local burn after the pass without a Night close or an internal read.
- **Naive `acres` on the legacy unzoned path still mean-dilutes.**
  `applyFertilizerWorkOrder` (`crop-operations.ts:528`) uses
  `fertilizerNutrientApplication(rate, order.acres / field.acres, ...)`; on an unzoned field a partial
  `acres` order is averaged over the whole field rather than deposited locally. This is the residual
  version of the suspected seam for fields without management zones.

## Evidence

- `runtime-probed`: `probes/probe-03-local-nutrient-deposit.seed1.ts` / `.out`,
  `probes/probe-02-coverage-truth.seed1.ts` / `.out`
- `source-verified`: `src/farmbench/engine/spatial-nutrients-spray-health.ts#applyFertilizerToZones`,
  `#coverageCappedRate`; `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit`;
  `src/farmbench/engine/crop-operations.ts#applyFertilizerWorkOrder`;
  `src/farmbench/engine/spatial/grid-tick.ts#applyZoneCommitDeltas`
- `doc-verified`: `lat.md/spatial-internals.md#Cell nutrient and spray health`,
  `lat.md/scheduler.md#Coverage and zones`

## Outcome

**Zone-local deposit works; sub-zone partial coverage is inert.** Halving a field by zone selection
is honest and never averaged field-wide, but the `workedFraction` guard is dead in live runs and the
burn result is not observable.

**Post-implementation (2026-12-31): fixed.** The mask-derived `workedFraction` is now passed through
`applyZoneDECommit`, and the burn/strike truth is observable via `get_field_status` zone rows
(`qDay`, `burn`, `sprayDamage`, `applicationLog`) and `get_zone_detail` — test + probe 1.

