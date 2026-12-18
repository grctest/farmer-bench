# Stage 6 — Seasonal outcome

**Question.** Do yield and marketing settlement reflect the realized water
regime, not just the forecast?

**Evidence.** Source-verified; runtime not re-probed.

## Intended design

`lat.md/crops.md#Yield and harvest` says yield is potential reduced by water,
nitrogen, heat, frost, lodging and pests, with
`1 - Y/Ym = Ky * (1 - ETa/ETm)` via `WATER_STRESS_KY`/`etDeficitYieldFactor`;
harvest grade and moisture come from `harvestGrade`/`drydownMoisture`, and
`harvestToInventory` is the single lot-mint choke point. The observation's
`explain` block publishes `yieldLimiters`, `qualitySplit` and `pollinationPct`,
built from the same helpers harvest completion calls. `lat.md/crops.md#Harvest
summaries` persists one bounded summary per field/crop-year with revenue, cost
and net.

## What works (source-verified)

- `yield.ts#biologicalYield` (29) folds the stand's accumulated daily quality
  product onto `yieldPotential`; `harvestedYield` (76) applies stress factors.
  `yield.ts#WATER_STRESS_KY` (199) and `#etDeficitYieldFactor` (312) are live at
  `agronomy.ts` 246–252 and 1946, so realized ET deficits change the lot.
- `observe-views.ts#harvestExplainView` calls the same helpers as harvest
  completion (`observe.ts` docs, `lat.md/crops.md#Observation and advisory
  views`), so the agent sees `yieldLimiters`, `qualitySplit` and `pollinationPct`
  without a parallel derivation.
- `harvest-summary.ts#upsertHarvestSummary` persists `revenueCents`, `costCents`
  and `netCents = revenue − cost` per `fieldId:cropId:yearIndex`;
  `get_nav_breakdown` publishes dual holding/forced marks (`lat.md/scoring.md#NAV and outcomes`).
- `get_harvest_summary` / `manage_harvest#status` returns the retained series so a
  December harvest still reads in the recap.

## What is broken or missing for the agent

1. **No readout attributes yield variance to water.** The `explain` block lists
   generic limiters, but there is no "rainfall regime → ET deficit → yield lost"
   bridge, and no comparison of realized vs expected seasonal rainfall in the
   yield view. The agent cannot tell whether a poor result came from the rain
   regime or from management.
2. **Forecast-skill feedback is scored against the wrong weather**
   (`forecastCalibrationReport` called without `climate` in `info-economy.ts`,
   finding **M3**), so the agent's learned forecast accuracy does not reflect the
   regime it actually farmed.
3. **The season-to-date basis is inconsistent** between the weather view and the
   field observation (finding **M6**), so the two numbers an agent would compare
   against harvest outcome are off by one day.

## Fix

- Add a water-attribution row to `observe-views.ts#harvestExplainView`: realized
  ET deficit, `kyForCropStage`, the `etDeficitYieldFactor` and the
  `seasonAnchorGapMm` used, all from the same settlement helpers.
- Pass `state.climate` into the calibration calls (M3) and unify the
  season-to-date cut-off (M6) before using the gap as an outcome explainer.
