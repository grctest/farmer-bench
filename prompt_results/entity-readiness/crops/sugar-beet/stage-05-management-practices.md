# Stage 5 - Management practices: best and worst

**Stage verdict: Partially functional (source-verified).**
**Evidence basis:** source-only; runtime **not re-probed**.

## Intended reality

Best practice is a prepared stone-free seedbed at 55,000 seeds/ac with a 0.65 stand fraction and 34 L/ha,
correct depth, irrigation, weed control, timely defoliation, label/PHI/REI compliance and a plow booked next
season. Worst practice is planting wet/frozen, forcing an untrafficable field, an out-of-calibration
planter/sprayer, skipping defoliation, or using a generic lifter that bruises roots and raises tare. Each
intervention must persist, blocked work must stay recoverable, and `beet_defoliator_lifter` must be enforced
by machine scope.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Seedbed / downforce | `src/farmbench/engine/crop-interventions.ts#plantingSeedbedFactor`, `#downForceEstablishmentFactor` | source-verified |
| Spray / drift / REI | `crop-interventions.ts#sprayCoverageEfficacy`, `#applySprayDriftComplaints`, `#reiEntryOutcome` | source-verified |
| PHI at harvest | `src/farmbench/engine/crop-completion-harvest.ts` PHI scan -> `phiViolated` -> sample |
| Crop-scoped lifter enforced | `src/farmbench/engine/scheduler/machine-capability.ts` root-crop gate; `catalog/data/equipment.json` `beet_defoliator_lifter` (specialist, `['sugar_beet']`) | source-verified |
| Defoliation is a real pass | harvest operation requires the lifter; `beet_defoliator_lifter` capabilities | source-verified |
| Plow next season | `src/farmbench/engine/crop-completion.ts#PLOW_REQUIRED_AFTER_CROPS`; carry-over hold; till clears | source-verified |
| Recoverable blocked work | `src/farmbench/engine/scheduler/carry-over.ts#setResumeConditions`, `#autoResumeDecision`; activation view | source-verified |
| Generic planter accepted | `machine-capability.ts` scoped-planter check only for non-empty scope; `planter_8row` scope `[]` | source-verified |

## End-to-end trace

- **Public tool/action:** `plant_field`, `spray_field`, `harvest_field`, `create_work_order`/`activate_work_order`, `configure_machine`.
- **Schema/registration/availability:** `fieldWorkToolEntries`, `schedulerToolEntries`, `machinery-configure.ts`.
- **Handler:** `createPlantingWorkOrder`, `createOperationWorkOrder`, `createHarvestWorkOrder`; `applyCropWorkOrderCompletion`.
- **Engine mutation:** stand population/quality, soil, plow marker, residue.
- **Scheduler/Night caller:** `createSchedulerSystem`; combine/lifter loss pass.
- **Persisted state/invariants:** work order, field/stand, machinery.
- **Observation/alert:** activation view, plow alert, work-window codes.
- **Ledger/NAV settlement:** fuel/wear, seed and product consumption.

## Discrepancies

- **SGB-02 (High, shared root cause with potato POT-04):** a universal row-crop planter is accepted for sugar-beet planting; only the lift side is crop-scoped.
- The `beet_defoliator_lifter` requirement on harvest is enforced for root crops.
