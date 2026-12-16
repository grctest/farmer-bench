# Stage 2 - Planting into a rain-prone window

## What works (source-verified)

- `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES` fixes per-crop optimum
  days and early/late yield slopes; `#CALIBRATED_PLANTING_WINDOWS` and
  `#calibratedPlantingCropForCrop` supply the calibrated window, and
  `#calibratedPlantingSoilTempGate(cropId, soilTempC)` is a hard boolean gate
  against `minSoilTempC` (throws `RangeError` for an unknown crop or non-finite
  temperature).
- `src/farmbench/tools/work-order-planning.ts#plantingWindowsForCrop` converts the
  window to run days with `minSoilTempC`, `finalPlantingRunDay` and late tiers;
  `#plantingWindowDeadlines` emits `planting_window` deadlines naming
  `enablingTool: 'plant_field'`.
- `plant_field` books a planting work order through
  `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder`
  (zoned variant `createZonedPlantingWorkOrder`), binds machine and operator on
  activation (`src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder`),
  and posts seed expense once at dispatch
  (`src/farmbench/engine/scheduler/index.ts#runScheduler`).
- Cold seedbeds are reported and reduce predicted germination; the whole-field
  and zoned tools reject only a zero predicted seed quality
  (`lat.md/crops.md#Planting timing and weather losses`, source-verified in the
  planting tool).

## Gaps for an agent

- The soil-temperature gate and the crust risk are not joined: a field can pass
  the 10 C gate and still be one rain event from 20-35% emergence loss. The
  planting readout does not price that forward risk (see 03).
- No tool surfaces "rain in the next 48h" as a planting hazard beside the gate;
  the agent must infer it from the forecast band itself.

## Verdict

Planting is **exposed, reachable and functional**; the weather-risk join is a
design gap, not a wiring failure.
