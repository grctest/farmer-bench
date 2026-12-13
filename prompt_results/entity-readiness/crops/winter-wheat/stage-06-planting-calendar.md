# Stage 06 - Planting calendar: right, too early, too late (`winter_wheat`)

- **Verdict:** Partially functional
- **Evidence class:** source-verified; runtime **not re-probed**.
- **Prompt contract:** window Aug 25 - Oct 5, optimum Sep 1-20; final planting day 290; `PLANTING_SLOPES` autumn optimum; `plantingDateYieldFactor`/`calibratedPlantingYieldFactor`, `soilTemperatureGate`, `finalPlantingCoverage`/`FINAL_PLANTING_VOID_FACTOR` live; replant rebinds resources; prevented planting uses day 290; cross-year harvest must be schedulable.

## Claimed behaviour

Autumn planting should be priced from a September optimum, gated at a 4 C soil temperature, void after day 290, and the crop should be schedulable into the next year's harvest.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Catalog window | Pass | `winter_wheat.json` Aug 25 - Oct 5, optimal Sep 1-20 |
| Legacy slope | Pass | `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES.winter_wheat` optimal day 253, 0.002 early / 0.005 late, 4 C gate |
| Calibrated tiers | Pass | `#CALIBRATED_PLANTING_WINDOWS.winter_wheat` optimal 244-263, -0.5%/day 264-275, -1%/day after 276; `#calibratedPlantingYieldFactor`, `#calibratedPlantingSoilTempGate` |
| Soil temperature gate | Pass | `#soilTemperatureGate` (4 C) |
| Final planting / void | Pass | `#FINAL_PLANTING_DAYS.winter_wheat` = 290 (`NON_RMA_FINAL_PLANTING_DAYS`); `#finalPlantingCoverage` -> `void_uninsured`; `#FINAL_PLANTING_VOID_FACTOR` 0.7 |
| Prevented planting | Pass | Insurance paths read the same `FINAL_PLANTING_DAYS` |
| Replant | Pass | scheduler `-R` order + `applyPlantCompletion` replant acceptance |
| Cross-year harvest schedulable | Fail in default horizon | Harvest Jul 5-20 `year_offset 1` -> run days 492-507; a 365-day run cannot reach it (`src/farmbench/engine/run-config.ts#HARVEST_HORIZON_REQUIREMENTS.winter_wheat` = 730). Planting is still allowed and discloses `requiresMultiYear: true` (`registry-work-order-planting.ts`, lines 1665-1701) |
| Whole-field window arithmetic | Fail | `src/farmbench/tools/registry-work-order-harvest.ts` (lines 332-341): for `yearOffset >= 1`, `startOrdinal = 365 + window.startDay` but `endOrdinal = window.endDay` (no 365 offset), so any year-1 absolute day > ~142 is "outside" - the correct Jul window can never pass |

## Trace

`plant_field` -> `createPlantingWorkOrder` -> `plantingWindowsForCrop` -> `calibratedPlantingYieldFactor` -> `applyPlantCompletion` -> stand persisted with `plantingYear`. Next year: `harvest_field` -> `createHarvestWorkOrder` -> `cropCalendarWindow(harvest.window, 1)` -> absolute-day comparison -> work order or `OUTSIDE_HARVEST_WINDOW`.

## Findings

- WW-01 (Critical): in the default 365-day horizon the harvest is unreachable while planting is allowed and seed/labour/fungicide capital is spent. The horizon is disclosed but the default run cannot complete the entity.
- WW-03 (High): even with a 730-day horizon, the whole-field harvest window check can never pass for a year-offset harvest because `endOrdinal` omits the 365-day offset. (Zoned harvest bypasses the check - WW-04.)
- WW-12 (Low): the refusal's `enablingTool: 'end_day'` cannot extend the run horizon; the guide says `season --days 730`.

## Notes

`createPlantingWorkOrder` derives the horizon fields from published state (`harvestHorizonDaysForCrop`), so the agent is warned. No runtime probe.
