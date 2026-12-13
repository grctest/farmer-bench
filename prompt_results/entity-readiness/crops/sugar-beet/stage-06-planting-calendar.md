# Stage 6 - Planting calendar: right, too early, too late

**Stage verdict: Fully functional (source-verified).**
**Evidence basis:** source-only; runtime **not re-probed**.

## Intended reality

Window Mar 25-Apr 30, optimum Apr 1-20, final planting day 130, a slope optimum in early April with a
smaller early loss and steeper late loss, and live 4 C gate, calibrated factor, coverage and 0.7 void factor.
Too early means crusting/stand kill/replant cost; too late means the 1,550 GDD target is missed, voided
coverage and roots still sizing at frost. Replant must rebind seed, labour and a machine, and insurance
prevented-planting must use the same calendar.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Catalog window/optimum | `catalog/data/crops/sugar_beet.json` | source-verified |
| Final planting day 130 | `src/farmbench/engine/timing-curves.ts#NON_RMA_FINAL_PLANTING_DAYS.sugar_beet = 130`, `#FINAL_PLANTING_DAYS`, `#finalPlantingDayForCrop` | source-verified |
| Void factor 0.7 | `timing-curves.ts#FINAL_PLANTING_VOID_FACTOR`; `src/farmbench/engine/crop-completion.ts` (`lateInsuranceFactor`) | source-verified |
| Calibrated window | `timing-curves.ts#CALIBRATED_PLANTING_WINDOWS.sugar_beet` (Apr 1-20, 4 C, 0.008/day late), `#calibratedPlantingCropForCrop`, `#calibratedPlantingYieldFactor`, `#calibratedPlantingSoilTempGate` | source-verified |
| Legacy slope | `timing-curves.ts#PLANTING_SLOPES.sugar_beet` (optimalDay 100, 0.002/0.008, 4 C) | source-verified |
| Replant | `timing-curves.ts#REPLANT_TRIGGERS.sugar_beet`, `#replantTriggered`, `#replantFeasibleForDay`; `src/farmbench/tools/registry/scheduler.ts` follow-up order; `get_replant_advice` | source-verified |
| Insurance calendar | `src/farmbench/engine/insurance-engine.ts`, `#preventedPlantingClaimKey`; `insurance-night.ts#insuranceSettlementNight` | source-verified |
| Window published | `src/farmbench/tools/work-order-planning.ts#plantingWindowsForCrop`, `#plantingWindowDeadlines` | source-verified |

## End-to-end trace

- **Public tool/action:** `plant_field`, `get_planting_advice`, `get_crop_guide`, `create_work_order`, `file_insurance_claim`.
- **Schema/registration/availability:** `fieldWorkToolEntries`; replant follow-up allocation.
- **Handler:** `createPlantingWorkOrder` -> `applyPlantCompletion`.
- **Engine mutation:** population, `plantingFitness`, crust loss, `replantRecommended`.
- **Scheduler/Night caller:** agronomy crusting pass; scheduler rebinds.
- **Persisted state/invariants:** `CropStand`, history, insurance markers.
- **Observation/alert:** window deadlines, outside-window warning, replant advice.
- **Ledger/NAV settlement:** seed consumed once; void coverage at 0.7.

## Discrepancies

None at this stage. The window, 4 C gate, day-130 deadline and calibrated tiers are consumed.
