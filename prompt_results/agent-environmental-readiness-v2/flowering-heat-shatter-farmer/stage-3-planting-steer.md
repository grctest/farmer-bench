# Stage 3 — Planting steer

**Verdict: Planting work orders shift flowering date, but the agent has no tool to evaluate a candidate sowing date against forecast heat.** The steering lever exists in physics; the decision surface does not.

## Design intent

`lat.md/crops.md#Planting timing and weather losses` defines optimum windows and late tiers; the persona uses planting date to steer anthesis away from hot windows.

## Traced caller chain

`plant_field` → `crop-completion.ts#applyPlantCompletion` → `phenology.ts#createCropStand:352-404` (stores `plantingDay`, sets `predictedFloweringDay` via `:23-50`) → `predictedFloweringDayFor(plantingDay, gddTarget, dailyGdd, floweringFraction)`.

## What works (source-verified)

- `predictedFloweringDayFor` returns `plantingDay + round(gddTarget × floweringFraction / dailyGdd)` with `FLOWERING_GDD_FRACTION = 0.6` (`phenology.ts:23-50,131-132`), so sowing a stand earlier or later deterministically moves the published flowering day.
- Planting windows and late tiers are priced (`timing-curves.ts#calibratedPlantingYieldFactor:404-421`, `#PLANTING_SLOPES:36-158`), so a steer has a cost.

## What is broken / missing for an AI agent (source-verified / probed)

- The projection uses a flat `CALIBRATED_DAILY_GDD = 12` (`phenology.ts:14,39`) rather than the seeded daily temperature path (`[runtime-probed]` real seasonal GDD varies by base/upper and day); two candidate sowing dates can be compared only by a synthetic constant, not by realized heat exposure.
- `get_planting_thermal_advice` is advertised in `input-schema-fallbacks.json#tools` (`cropId/plantingDay`) but has no handler under `src/farmbench/tools/**`.
- No tool returns a forecast heat distribution at the projected flowering date; `forecastWeatherWithConfidence` exists (`weather.ts`) but is exposed only as a general read, not composed into a bloom-risk decision.

## How to fix

Register a `get_planting_thermal_advice` tool that projects flowering from the real seeded weather path and reports the p10/p50/p90 tMax window at that date plus the crop's `FLOWERING_HEAT_RULES` threshold, with `enablingTool: 'plant_field'`. Replace the flat `CALIBRATED_DAILY_GDD` in the published projection with the same `gddForDay` integration used by settlement.
