# Findings and fixes

Severity-ranked findings for the warm-winter vernalization lens. All are source-verified
against current `src/`; none is a runtime claim (no run was executed). Counts: **Critical 0,
High 1, Medium 9, Low 2 (12)**.

## High

### V1 - A 365-day run cannot complete the winter-crop loop

- Where: `src/farmbench/catalog/data/crops/winter_wheat.json` (`harvest.year_offset: 1`),
  `src/farmbench/engine/run-config.ts#requiredHarvestHorizonDays` (730),
  `src/farmbench/tools/registry-work-order-harvest.ts` (`OUTSIDE_HARVEST_WINDOW`,
  `reason: 'year-offset harvest is unreachable in a 365-day run'`).
- Why: winter wheat is planted in the fall and harvested the following July; a one-season run
  has no harvest window, no revenue and no spring window left to replant after a fall planting.
- Impact: the persona "run this narrow farm and turn a profit" is unwinnable in 365 days; the
  year settles only costs. The failure is disclosed but not resolvable.
- Fix: run the lens at 730 days, seed an opening winter-wheat stand, or add an in-season
  repair path (terminate + fall cover/next winter crop) so the season settles a real decision.

## Medium

### V2 - The winter-survival haircut is planting-date-only
`timing-curves.ts#calibratedPlantingYieldFactor` uses the calendar tiers; actual winter weather and chill satisfaction never change it (`crop-completion.ts#applyPlantCompletion`). Fix: add a weather-driven survival term or rename it a late-planting haircut.

### V3 - Inconsistent vernalization fallback between GDD and stage
`agronomy.ts#quarterlyCropGdd` treats `cropId === 'winter_wheat'` as long-day without the catalog flag, while `phenology.ts#stageForStandGdd` blocks only when `vernalizationIncluded === true`. Fix: one shared predicate.

### V4 - Zoned chill uses air temperature, whole fields use soil temperature
`crop-zones.ts#advanceAllZones` falls back to `(tMin + tMax)/2`; `agronomy.ts` uses `field.soil.temperatureC`. Fix: carry the soil read into zone ticks.

### V5 - Legacy chilling estimate applies today's temperature retroactively
`agronomy.ts#chillingHoursSincePlanting` computes `elapsedDays × rate(current soilTemp)`; one cold snap can fake a fully chilled warm winter. Fix: integrate daily weather or report unknown without the counter.

### V6 - Vernalization readout published for non-vernalizing crops
`observe-views.ts#vernalizationReadout` has no `vernalizationIncluded` check, so corn reports a 600-hour winter-wheat shortfall in `get_field_status`/observation. Fix: gate it.

### V7 - No chilling band, rate or projection is exposed
`CHILLING_SOIL_TEMP_C` (7), `WARM_NIGHT_CHILL_SHARE` (0.15) and hours-per-night are not published; no forecast of the seasonal total. Fix: publish them with a projection.

### V8 - No counterfactual lens for vernalization/winter wheat
`COUNTERFACTUAL_LENSES` (`runner/lifecycle-drivers-environmental.ts`) has no winter-crop lens, so careful-vs-neglect evidence for this seam is not priced. Fix: add a lens pair (planted on time vs late, or cold winter vs warm).

### V9 - No failed-winter alert or retirement
An unsatisfied stand stays `vegetative` with no engine event; the agent must notice from status. Fix: raise a failed-vernalization alert with terminate/replant enabling tools when the chill window closes.

### V10 - Planting is allowed despite the multi-year horizon
`registry-work-order-planting.ts` returns `requiresMultiYear: true` but does not refuse; the agent can spend the season's capital on an unharvestable crop. Fix: require an explicit acknowledgement or refuse in 365-day runs.

## Low

### L1 - Two shapes for one concept
`get_field_status` has `vernalizationSatisfied`; the observation/derived readout has only hours/shortfall/basis. Fix: share one readout.

### L2 - Warm winters still accrue 15% chill
`nightChillHoursForSoilTemp` never returns zero, so over a long enough stand a warm winter can eventually satisfy the requirement; the status does not say when that would happen. Fix: state the projection.

## Severity summary

| Severity | Count | Ids |
| --- | --- | --- |
| Critical | 0 | - |
| High | 1 | V1 |
| Medium | 9 | V2-V10 |
| Low | 2 | L1, L2 |
