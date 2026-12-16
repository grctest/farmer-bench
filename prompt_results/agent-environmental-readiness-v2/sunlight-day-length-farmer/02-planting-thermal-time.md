# Stage 2 - Planting for thermal time

## What works (source-verified)

- `plant_field` books planting orders through
  `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder`;
  completion opens a stand via `src/farmbench/engine/phenology.ts#createCropStand`
  with `plantingDay`/`plantingYear`, base and upper temperatures from catalog.
- Planting windows come from `src/farmbench/tools/work-order-planning.ts#plantingWindowsForCrop`
  and the calibrated tables, with soil-temperature gates
  (`timing-curves.ts#calibratedPlantingSoilTempGate`).
- Development accrues from the sowing date: `daysSincePlanting` and GDD are
  stand-relative, not calendar-flat.

## Gaps for an agent

- The planting readout gives a window and a soil gate but not the projected
  GDD-to-stage timeline for each candidate planting day (the flowering
  projection `predictedFloweringDayFor` is advisory and assumes a calibrated
  daily GDD, not weather). An agent choosing among days in the window has no
  thermal-time comparison in the tool result (Low).

## Verdict

**Reachable and functional**: stands really open with a sowing stamp and
accumulate from it.
