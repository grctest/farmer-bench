# Stage 6 - Planting calendar: right, too early, too late

**Stage verdict: Fully functional (source-verified), with one Low slope mismatch.**
**Evidence basis:** source-only; runtime **not re-probed**.

## Intended reality

The full window is Mar 20-Apr 25 with an optimum of Mar 25-Apr 10; the RMA final planting day is derived
from `FINAL_PLANTING_DAYS` (barley = day 125, May 5). `PLANTING_SLOPES` should give an optimum near late
March/early April with a smaller early loss slope and a steeper late slope. `plantingDateYieldFactor`/
`calibratedPlantingYieldFactor`, `soilTemperatureGate`/`calibratedPlantingSoilTempGate`, `finalPlantingCoverage`
and `FINAL_PLANTING_VOID_FACTOR = 0.7` must all be live on the 4 C gate. Too early means crusting and stand
kill; too late means lost GDD, a voided coverage deadline and heading/grain fill pushed into July heat. A
replant work order must rebind seed, labour and a machine and produce a new stand, and insurance
prevented-planting must use the same calendar.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Catalog window and optimum | `catalog/data/crops/barley.json` (`planting.window`, `optimal_window`) | source-verified |
| Final planting day 125 | `src/farmbench/engine/timing-curves.ts#NON_RMA_FINAL_PLANTING_DAYS.barley` = 125, `#FINAL_PLANTING_DAYS`, `#finalPlantingDayForCrop` | source-verified |
| Void factor and coverage | `timing-curves.ts#FINAL_PLANTING_VOID_FACTOR` (0.7), `#finalPlantingCoverage`; consumed in `src/farmbench/engine/crop-completion.ts` (`lateInsuranceFactor`) | source-verified |
| Calibrated window applies | `timing-curves.ts#CALIBRATED_PLANTING_WINDOWS.spring_grain` (Apr 1-25, 4 C, -1.0%/day after May 1), `#calibratedPlantingCropForCrop` maps barley -> `spring_grain`, `#calibratedPlantingYieldFactor`, `#calibratedPlantingSoilTempGate` | source-verified |
| Legacy slope | `timing-curves.ts#PLANTING_SLOPES.barley` (optimalDay 105, early 0.002, late 0.005, 4 C), `#plantingDateYieldFactor` | source-verified |
| Replant path | `timing-curves.ts#REPLANT_TRIGGERS.barley`, `#replantTriggered`, `#replantFeasibleForDay`; follow-up order allocation in `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries`; `get_replant_advice` | source-verified |
| Insurance uses the same calendar | `src/farmbench/engine/insurance-engine.ts` (policy deadlines from the live RMA calendar and `FINAL_PLANTING_DAYS`), `#preventedPlantingClaimKey`; `src/farmbench/engine/finance/insurance-night.ts#insuranceSettlementNight` | source-verified |
| Planting window is published | `src/farmbench/tools/work-order-planning.ts#plantingWindowsForCrop` (prefers the calibrated crop), `#plantingWindowDeadlines` | source-verified |
| Frost gate at planting | `src/farmbench/engine/water-rights.ts#FROST_TENDER_CROPS`, `#frostPlantingGate`; `src/farmbench/tools/work-order-planning.ts#plantingFrostStandFails` | source-verified |

## End-to-end trace

- **Public tool/action:** `plant_field`, `get_planting_advice`/`get_crop_guide`, `create_work_order` (replant),
  `file_insurance_claim` (prevented planting).
- **Schema/registration/availability:** `fieldWorkToolEntries`; replant follow-up allocated by
  `allocateWorkOrderId` with a `-R` suffix in `schedulerToolEntries`.
- **Handler:** `createPlantingWorkOrder` -> `applyPlantCompletion` (`plantingFitness` = calibrated/timing x
  herbicide x unharvested carry, then `lateInsuranceFactor`).
- **Engine mutation:** stand created with population, `plantingFitness`, `crustLossPct`, `replantRecommended`.
- **Scheduler/Night caller:** agronomy crusting pass; scheduler rebinds the replant order.
- **Persisted state/invariants:** `CropStand`, `fieldHistory`, insurance policy markers.
- **Observation/alert:** `planting_window` deadlines keyed by field and crop with `enablingTool: plant_field`;
  `outside_catalog_window` warning; replant advice.
- **Ledger/NAV settlement:** seed consumed once; insurance coverage void at 0.7x fitness.

## Discrepancies

- **BAR-06 (Low):** `PLANTING_SLOPES.barley.optimalDay = 105` (Apr 15) is outside the catalog optimum
  (Mar 25-Apr 10). Settlement uses the calibrated `spring_grain` window, so this is a dormant fallback
  mismatch rather than a settlement error.
