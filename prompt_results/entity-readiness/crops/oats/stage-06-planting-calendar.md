# Stage 06 - Planting calendar: right, too early, too late (`oats`)

- **Verdict:** Fully functional
- **Evidence class:** source-verified; runtime **not re-probed**.
- **Prompt contract:** window Mar 20 - Apr 25, optimum Apr 1-15; final planting day 120; `PLANTING_SLOPES` early-spring optimum; `plantingDateYieldFactor`/`calibratedPlantingYieldFactor`, `soilTemperatureGate`/`calibratedPlantingSoilTempGate`, `finalPlantingCoverage`/`FINAL_PLANTING_VOID_FACTOR` live; replant rebinds resources; prevented planting uses day 120; bu/ac seed debited on plant and replant.

## Claimed behaviour

Oats should be plantable in early spring, gated by a 4 C soil temperature, penalised after the spring optimum, and void after day 120.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Catalog window | Pass | `oats.json` Mar 20 - Apr 25, optimal Apr 1-15 |
| Legacy slope | Pass | `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES.oats` optimum day 100 (Apr 10), 0.002 early / 0.005 late, 4 C gate |
| Calibrated tiers | Pass | `#CALIBRATED_PLANTING_WINDOWS.spring_grain` optimal 91-115 (Apr 1-25), -1%/day after day 122 (May 2); `#calibratedPlantingCropForCrop('oats')` -> `spring_grain`; `#calibratedPlantingYieldFactor`, `#calibratedPlantingSoilTempGate` |
| Soil temperature gate | Pass | `#soilTemperatureGate` (4 C) |
| Final planting / void | Pass | `#FINAL_PLANTING_DAYS.oats` = 120 (`NON_RMA_FINAL_PLANTING_DAYS`); `#finalPlantingCoverage` -> `void_uninsured`; `#FINAL_PLANTING_VOID_FACTOR` 0.7 |
| Prevented planting | Pass | Insurance paths read the same `FINAL_PLANTING_DAYS` |
| Replant | Pass | scheduler `-R` order + `applyPlantCompletion` replant acceptance |
| Seed debited | Pass | `postPlantingSeedExpense`; bu/ac lot conversion via `seedRateSeedsPerAcre` |

## Trace

`plant_field` -> `createPlantingWorkOrder` -> `plantingWindowsForCrop` -> `calibratedPlantingYieldFactor` -> `applyPlantCompletion` -> stand. Insurance: `enroll_insurance`/`claim_prevented_planting` read `FINAL_PLANTING_DAYS`.

## Findings

- OA-07 (Low): the day-120 final planting date (Apr 30) is five days after the catalog planting window closes (Apr 25). A crop planted Apr 26-30 is outside the published window but still insured; the two calendars should agree or the gap should be documented.

## Notes

`plantingWindowsForCrop` displays the catalog optimum while the calibrated spring-grain tiers price the late season. No runtime probe.
