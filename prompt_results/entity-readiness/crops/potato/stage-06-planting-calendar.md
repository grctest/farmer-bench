# Stage 6 - Planting calendar: right, too early, too late

**Stage verdict: Fully functional (source-verified).**
**Evidence basis:** source-only; runtime **not re-probed**.

## Intended reality

Window Mar 25-May 5, optimum Apr 5-25, RMA final planting day 140, a slope optimum in early April with a
smaller early loss and steeper late loss, and live 7.2 C gate, calibrated factor, coverage and 0.7 void
factor. Too early means seed-piece rot, crusting and stand kill; too late means lost GDD, voided coverage
and tubers still bulking at blight/frost. A replant order must rebind seed pieces, labour and the potato
planter and produce a new stand, and insurance prevented-planting must use the same calendar.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Catalog window/optimum | `catalog/data/crops/potato.json` | source-verified |
| Final planting day 140 | `src/farmbench/engine/timing-curves.ts#NON_RMA_FINAL_PLANTING_DAYS.potato = 140`, `#FINAL_PLANTING_DAYS`, `#finalPlantingDayForCrop` | source-verified |
| Void factor 0.7 | `timing-curves.ts#FINAL_PLANTING_VOID_FACTOR`; `src/farmbench/engine/crop-completion.ts` (`lateInsuranceFactor`) | source-verified |
| Calibrated window | `timing-curves.ts#CALIBRATED_PLANTING_WINDOWS.potato` (Apr 5-25, 7.2 C, 0.008/day late), `#calibratedPlantingCropForCrop`, `#calibratedPlantingYieldFactor`, `#calibratedPlantingSoilTempGate` | source-verified |
| Legacy slope | `timing-curves.ts#PLANTING_SLOPES.potato` | source-verified |
| Replant | `timing-curves.ts#REPLANT_TRIGGERS.potato` (10,560 / 17,600 / day 125), `#replantTriggered`; `src/farmbench/tools/registry/scheduler.ts` follow-up order; `get_replant_advice` | source-verified |
| Insurance calendar | `src/farmbench/engine/insurance-engine.ts` (live RMA calendar, `FINAL_PLANTING_DAYS`), `#preventedPlantingClaimKey`; `insurance-night.ts#insuranceSettlementNight` | source-verified |
| Window published | `src/farmbench/tools/work-order-planning.ts#plantingWindowsForCrop`, `#plantingWindowDeadlines` | source-verified |

## End-to-end trace

- **Public tool/action:** `plant_field`, `get_planting_advice`, `get_crop_guide`, `create_work_order`, `file_insurance_claim`.
- **Schema/registration/availability:** `fieldWorkToolEntries`; replant order `-R` allocation.
- **Handler:** `createPlantingWorkOrder` -> `applyPlantCompletion`.
- **Engine mutation:** stand population, `plantingFitness`, `crustLossPct`, `replantRecommended`.
- **Scheduler/Night caller:** agronomy crusting pass; scheduler rebinds.
- **Persisted state/invariants:** `CropStand`, history, insurance markers.
- **Observation/alert:** planting-window deadlines, outside-window warning, replant advice.
- **Ledger/NAV settlement:** seed consumed once; void coverage at 0.7.

## Discrepancies

None at this stage. The catalog window, 7.2 C gate, day-140 deadline and calibrated tiers are consumed.
