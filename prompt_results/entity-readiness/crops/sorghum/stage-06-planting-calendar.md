# Stage 06 - Planting calendar: right, too early, too late (`sorghum`)

- **Verdict:** Fully functional
- **Evidence class:** source-verified; runtime **not re-probed**.
- **Prompt contract:** window May 15 - Jul 5, optimum May 25 - Jun 20; final planting day 170; `PLANTING_SLOPES` late-spring/early-summer optimum; `plantingDateYieldFactor`/`calibratedPlantingYieldFactor`, `soilTemperatureGate`, `finalPlantingCoverage`/`FINAL_PLANTING_VOID_FACTOR` live; replant rebinds; prevented planting uses day 170; a Jul 5 planting with 1,300 GDD can mature before frost (verify or report).

## Claimed behaviour

Sorghum should be plantable from mid-May to early July, gated at 12 C soil, penalised after the calibrated optimum, and void after day 170.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Catalog window | Pass | `sorghum.json` May 15 - Jul 5, optimal May 25 - Jun 20 |
| Legacy slope | Pass | `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES.sorghum` optimum day 145, 0.003 early / 0.006 late, 12 C gate |
| Calibrated tiers | Pass | `#CALIBRATED_PLANTING_WINDOWS.sorghum` optimal 145-171, -0.6%/day after 172; `#calibratedPlantingYieldFactor`, `#calibratedPlantingSoilTempGate` |
| Soil temperature gate | Pass | `#soilTemperatureGate` (12 C) |
| Final planting / void | Pass | `#FINAL_PLANTING_DAYS.sorghum` = 170 (`NON_RMA_FINAL_PLANTING_DAYS`); `#finalPlantingCoverage` -> `void_uninsured`; `#FINAL_PLANTING_VOID_FACTOR` 0.7 |
| Prevented planting | Pass | Insurance paths read the same table |
| Replant | Pass | scheduler `-R` order + `applyPlantCompletion` replant acceptance |
| Jul 5 planting can mature | Not established | 1,300 GDD from run day ~127 with a 38 C upper cut; source arithmetic suggests roughly 70-90 warm-season days, which lands inside the Sep 15 - Oct 31 window in a normal year, but frost timing is seed-dependent and no run was made |

## Trace

`plant_field` -> `createPlantingWorkOrder` -> `plantingWindowsForCrop` -> `calibratedPlantingYieldFactor` -> `applyPlantCompletion` -> stand. Insurance: `enroll_insurance`/`claim_prevented_planting`.

## Findings

No source-level planting-calendar defect. The Jul 5 maturity question is a run-time question I did not run; it is reported as not established rather than asserted.

## Notes

The final planting day (Jun 19) sits inside the catalog window (ends Jul 5), which is the normal RMA late-planting structure. No runtime probe.
