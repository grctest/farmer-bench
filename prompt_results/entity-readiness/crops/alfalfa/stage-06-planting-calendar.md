# Stage 6 - Planting calendar: right, too early, too late

**Stage verdict: Fully functional (source-verified), with one Low insurance gap.**
**Evidence basis:** source-only; runtime **not re-probed**.

## Intended reality

The window is Aug 10-Sep 10 with no published optimum; the RMA final planting day is 250. The slope should show how a `per_cut` crop uses one planting entry: too early into hot dry soil gives poor establishment, too late misses the fall root-reserve window and raises winterkill. The planting factor, soil gate, coverage and 0.7 void factor must be live, a replant must rebind seed/labour/machine, and insurance prevented-planting must use the same calendar.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Catalog window | `catalog/data/crops/alfalfa.json` (Aug 10-Sep 10, `optimal_window: null`) | source-verified |
| Final planting day 250 | `src/farmbench/engine/timing-curves.ts#NON_RMA_FINAL_PLANTING_DAYS.alfalfa = 250`, `#FINAL_PLANTING_DAYS`, `#finalPlantingDayForCrop` | source-verified |
| Void factor 0.7 | `timing-curves.ts#FINAL_PLANTING_VOID_FACTOR`; `src/farmbench/engine/crop-completion.ts` (`lateInsuranceFactor`) | source-verified |
| Slope | `timing-curves.ts#PLANTING_SLOPES.alfalfa` (optimalDay 237 = Aug 25, 0.001 early / 0.004 late, 5 C), `#plantingDateYieldFactor` | source-verified |
| No calibrated window | `timing-curves.ts#calibratedPlantingCropForCrop('alfalfa')` returns null, so the slope path applies | source-verified |
| Establishment factor | `src/farmbench/engine/crop-quality.ts#alfalfaEstablishmentFactor` -> `crop-completion.ts:1049` | source-verified |
| Replant | `timing-curves.ts#REPLANT_TRIGGERS` has no alfalfa row; `get_replant_advice` reports no trigger | source-verified |
| Insurance calendar | `src/farmbench/engine/insurance-engine.ts#createInsurancePolicy` (final planting day only for RMA-profiled crops), `#preventedPlantingClaimKey` | source-verified (ALF-11) |

## End-to-end trace

- **Public tool/action:** `plant_field`, `get_planting_advice`, `create_work_order`, `file_insurance_claim`.
- **Schema/registration/availability:** `fieldWorkToolEntries`.
- **Handler:** `createPlantingWorkOrder` -> `applyPlantCompletion`.
- **Engine mutation:** stand, planting fitness, establishment factor.
- **Scheduler/Night caller:** agronomy.
- **Persisted state/invariants:** `CropStand`, history.
- **Observation/alert:** planting window; late-planting warning.
- **Ledger/NAV settlement:** seed consumed; void coverage at 0.7.

## Discrepancies

- **ALF-11 (Low):** the day-250 date is advisory for alfalfa; no RMA profile backs a prevented-planting claim.
- No alfalfa replant trigger exists; the stand is perennial and replant is a terminate-and-replant decision through the normal plant tool.
