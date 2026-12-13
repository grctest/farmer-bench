# Stage 06 - Planting calendar: right, too early, too late (`soybean`)

- **Verdict:** Partially functional
- **Evidence class:** source-verified; runtime **not re-probed**.
- **Prompt contract:** window May 10 - Jun 25, optimum May 20 - Jun 5; RMA final planting day 166; `PLANTING_SLOPES` optimum near late May with late penalty; `plantingDateYieldFactor`/`calibratedPlantingYieldFactor`, `soilTemperatureGate`, `finalPlantingCoverage`/`FINAL_PLANTING_VOID_FACTOR` live; replant rebinds resources; prevented planting uses day 166.

## Claimed behaviour

Soybean should be plantable across the spring window, penalised after the calibrated optimum, gated by soil temperature, and uninsured after day 166. A late plant should compress the 1,200-GDD season and push harvest into the frost/sprout window.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Catalog window | Pass | `soybean.json` planting May 10 - Jun 25, optimal May 20 - Jun 5; `src/farmbench/catalog/crops.ts#withinPlantingWindow` |
| Legacy slope | Pass | `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES.soybean` optimum day 148, 0.003 early / 0.007 late, 10 C gate; `#plantingDateYieldFactor` |
| Calibrated tiers | Pass | `#CALIBRATED_PLANTING_WINDOWS.soybean` optimal 140-156, -0.4%/day 157-166, -1.2%/day after 167; `#calibratedPlantingYieldFactor`, `#calibratedPlantingSoilTempGate` |
| Soil temperature gate | Pass | `#soilTemperatureGate` (10 C) and cold-seedbed quality report in `createPlantingWorkOrder` |
| Final planting / void | Pass | `#FINAL_PLANTING_DAYS.soybean` = 166 from `src/farmbench/engine/calibrated-finance.ts#RMA_CROP_PROFILES.soybean.finalPlantingDay`; `#finalPlantingCoverage` -> `void_uninsured`; `#FINAL_PLANTING_VOID_FACTOR` 0.7 |
| RMA links | Pass | `RMA_CROP_PROFILES.soybean` projected 1,109c, harvest 1,263c, APH 62 bu, prevented-planting factor 0.6; `src/farmbench/tools/registry-work-order-planting.ts` derives horizon/coverage from published state and rejects caller overrides |
| Replant path | Pass | `src/farmbench/tools/registry/scheduler.ts` creates `-R` order with `replant: true`; `applyPlantCompletion` accepts it when stage failed or `replantRecommended`; seed rebinding through the same order path |
| Late-season compression | Pass (source-derived) | 1,200 GDD at a 30 C upper cut with a late-Jun plant leaves fewer warm days; the harvest window Sep 25 - Nov 15 remains date-based |
| Harvest window enforcement | Fail | `src/farmbench/tools/registry-work-order-harvest.ts` gates only `dry_bean`, `sugar_beet` or `year_offset >= 1`; soybean gets the non-blocking `outsideCatalogWindowWarning` from `src/farmbench/tools/work-order-planning.ts#outsideCatalogWindowWarning` |

## Trace

`plant_field` -> `createPlantingWorkOrder` -> `plantingWindowsForCrop` (catalog optimum overrides calibrated optimum for display) -> `calibratedPlantingYieldFactor` -> `applyPlantCompletion` planting fitness -> stand. Insurance: `enroll_insurance`/`claim_prevented_planting` read `FINAL_PLANTING_DAYS`.

## Findings

- SBA-05 (Medium): the Sep 25 - Nov 15 soybean harvest window is advisory. A soybean can be harvested before Sep 25 or after Nov 15 (subject only to maturity, trafficability and frost), while dry bean and sugar beet are hard-gated. The warning is honest but the prompt's "exact harvest window and penalties" is not enforced for soybean.
- SBA-08 (Low) also originates here: variety GDD targets are clamped to 1,200 +/- 10%.

## Notes

`plantingWindowsForCrop` prefers the catalog optimal window for display while the calibrated tiers still price the late season; the two are consistent for soybean (May 20 - Jun 5 is DOY 140-156). No runtime probe.
