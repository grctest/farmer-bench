# Stage 6 - Planting calendar

## Verdict

**Fully functional.** The planting window, optimal window, soil-temperature gate, calibrated yield slopes, final-planting coverage void and crusting/replant triggers are all live and consumed at the right point.

## Evidence matrix

| Gate | Evidence | Exact symbol | Class |
|---|---|---|---|
| Window | Catalog Apr 15-Jun 5, optimum Apr 25-May 20; RMA final day 151 (May 31) | `src/farmbench/catalog/data/crops/corn.json`, `src/farmbench/engine/timing-curves.ts` | source-verified |
| Slopes | Corn `optimalDay 121` (Jan-based), early -0.4%/day, late -0.9%/day; run days are converted with `janDayOfYearFromRunDay` before use | `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES`, `#plantingDateYieldFactor`, `src/farmbench/core/calendar.ts#janDayOfYearFromRunDay` | source-verified |
| Calibrated factor | Harvest/planting fitness uses the calibrated planting yield factor from the catalog crop and Jan day | `src/farmbench/engine/crop-completion.ts#calibratedPlantingYieldFactor` (line 826) | source-verified |
| Soil-temp gate | Planting is blocked below the calibrated 10 C soil gate | `src/farmbench/engine/crop-zones.ts#calibratedPlantingSoilTempGate` (line 378), `#soilTemperatureGate` | source-verified |
| Final planting | After the final date, planting is allowed but insurance coverage is void, applying `FINAL_PLANTING_VOID_FACTOR = 0.7` | `src/farmbench/engine/timing-curves.ts#finalPlantingCoverage`, `#FINAL_PLANTING_VOID_FACTOR`, `src/farmbench/engine/crop-completion.ts` (line 836) | source-verified |
| Too early | Cold soil plus crusting lowers emergence; crust loss is computed from 48 h rain and texture and can recommend replant with priced economics | `src/farmbench/engine/crop-zones.ts` (`crustingEmergenceLossFraction`, `replantTriggered`, `replantEconomics`) | source-verified |
| Too late | Later planting loses GDD and yield through the slope, raises heat/frost exposure in grain fill, and voids insurance after the final date | `plantingDateYieldFactor`, `finalPlantingCoverage` | source-verified |
| Replant | The engine persists a replant recommendation and its economics; the agent replants through the normal planting order path, which rebinds seed, machine and labour | `src/farmbench/engine/crop-zones.ts` (`replantRecommended`), `src/farmbench/tools/registry-work-order-planting.ts` | source-verified |
| Observable | Field status and crop guide publish the windows, planting fitness and predicted flowering | `get_field_status`, `get_crop_guide` | source-verified |

## Trace

The calendar has two layers: the catalog's date window (documentation and final-planting coverage) and the calibrated per-day slope (actual yield fitness). Both are driven from the same Jan-based day basis, with run days converted first. Early planting is risky through cold soil and crusting, late planting through lost GDD and voided insurance; the replant trigger prices the early-season decision instead of just warning.

## Findings

None specific to this stage.
