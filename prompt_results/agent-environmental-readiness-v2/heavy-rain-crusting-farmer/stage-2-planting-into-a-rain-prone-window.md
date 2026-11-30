# Stage 2 — Planting into a rain-prone window

The agent binds a machine and operator to a planting work order only when the seedbed is trafficable and warm enough.

## What works
`lat.md/crops.md#Planting timing and weather losses` documents `PLANTING_SLOPES`, `calibratedPlantingSoilTempGate`, `finalPlantingCoverage` and the crusting curve. The gate is real: `src/farmbench/engine/timing-curves.ts:424-436` compares soil temperature to the calibrated per-crop minimum, and `crop-zones.ts:351` refuses a cold calibrated planting. Work orders are bound through the planting registry (`src/farmbench/tools/registry-work-order-planting.ts`), and settlement charges seed and labor (`src/farmbench/engine/crop-completion.ts`). `get_field_status` publishes texture, temperature, capacity and trafficability (`src/farmbench/engine/observe-views.ts:1518-1637`).

## What is broken or missing for an agent
No tool publishes a named "crust-risk window": the agent must infer it from texture plus `rainMmLast48h`, which is stale in the morning. This is the orientation gap described in Stage 1, not a broken planting mechanic.

## Fix
Expose a bounded `crustRiskBand` on the field observation, derived from `crustingEmergenceLossFraction` and the calibrated soil-temperature gate, so a planting decision can be justified before the night settlement.

## Evidence
[S] source-verified; [R] runtime-probed (seed-1 weather). See `lat.md/weather.md#Work windows` for the two trafficability gates.

## Renewal (current source)

Stage is fully functional: `calibratedPlantingSoilTempGate` and `PLANTING_SLOPES` (`src/farmbench/engine/timing-curves.ts`) gate sowing, `registry-work-order-planting.ts` binds the work order, and crust-thinned stands are replantable via `replantRecommended === true` (`:592-593`). No current-source gap remains in this stage.
