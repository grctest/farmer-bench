# Stage 5 - Management practices: best and worst

**Stage verdict: Fully functional (source-verified).**
**Evidence basis:** source-only; runtime **not re-probed**.

## Intended reality

Best practice is a prepared seedbed at 90 lb/ac with a 0.85 final-stand fraction, correct depth and
downforce, a fungicide timed to heading to suppress Fusarium, label/PHI/REI compliance, and a stubble/no-till
plan that earns the mulch bonus. Worst practice is planting into a wet or frozen seedbed, forcing an
untrafficable field, an out-of-calibration planter or sprayer, an unmatched header, or over-applying N and
losing the malting premium. Each intervention must change persisted state, blocked work must stay
recoverable, and straw residue must be reflected in field state.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Seedbed and downforce establishment | `src/farmbench/engine/crop-interventions.ts#plantingSeedbedFactor`, `#downForceEstablishmentFactor` (0.95/0.93/0.95 penalties, floor 0.85) | source-verified |
| Spray coverage, drift and REI | `crop-interventions.ts#sprayCoverageEfficacy`, `#applySprayDriftComplaints`, `#reiEntryOutcome` | source-verified |
| Fungicide timing at heading | `src/farmbench/engine/crop-quality.ts#fusariumTimingAdjustment`; `fungicideSprayedAtHead` in `crop-completion-harvest.ts` | source-verified |
| PHI is priced at harvest | `crop-completion-harvest.ts` PHI scan over completed spray orders -> `phiViolated` -> sample grade |
| No-till refusal of a till order | `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` via `tillageSystemForbids` | source-verified |
| Residue retention and cover termination | `crop-operations.ts#applyFieldOperationCompletion`; `src/farmbench/engine/soil.ts#coverCropNitrogenCredit`, `#residueFateCreditForBiomass` | source-verified |
| Mulch bonus | `src/farmbench/engine/timing-curves.ts#MULCH_BONUS_CROPS` (barley), consumed in `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` | source-verified |
| Prepaid amendment on seed lot | `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` -> `src/farmbench/engine/soil-amendments.ts#recordPrepaidAmendment` | source-verified |
| Blocked work is recoverable | paused orders with `ResumeConditions` in `src/farmbench/engine/scheduler/carry-over.ts#setResumeConditions`, `#autoResumeDecision`; `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder` | source-verified |
| Straw is reflected in field state | `crop-completion-harvest.ts` (`recoveredStrawKg` removed from residue, straw lot minted), `src/farmbench/engine/harvest-logistics.ts#setStrawFate` | source-verified |

## End-to-end trace

- **Public tool/action:** `plant_field`, `spray_field`, `harvest_field`, `create_work_order`/`activate_work_order`,
  `manage_harvest` (`set_straw_fate`), `set_tillage_system`.
- **Schema/registration/availability:** `fieldWorkToolEntries`, `schedulerToolEntries`, `harvestLogisticsToolEntries`.
- **Handler:** `createPlantingWorkOrder`, `createOperationWorkOrder`, `createHarvestWorkOrder`;
  `applyCropWorkOrderCompletion` dispatches to `applyPlantCompletion`/`applySprayWorkOrder`/`applyHarvestCompletion`.
- **Engine mutation:** stand population/quality, `sprayDamage`, resistance stamps, residue, straw lot,
  `establishmentBonusPct`, soil amendment record.
- **Scheduler/Night caller:** `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem`; spray efficacy
  at completion via `src/farmbench/engine/agronomy-spray-efficacy.ts#sprayEfficacyForField`.
- **Persisted state/invariants:** `WorkOrderState` + `WorkOrderEffectData`, field residue/compaction,
  `sprayResistance` records; invariants in `state/invariants.ts`.
- **Observation/alert:** activation view (`workOrderId`, `workOrderStatus`, `enablingTool`); mulch carry alert;
  work-window codes; `get_work_orders`.
- **Ledger/NAV settlement:** fuel/wear posted by the scheduler; seed and product inventory consumed; straw
  lot and grain lot enter inventory and NAV.

## Discrepancies

- **BAR-07 (Low):** the equipment catalog has no grain drill, so barley is planted with a universal
  row-crop planter. The capability gate accepts it because the planter's `crop_scope` is empty.
- Over-applied N is priced (BAR-01/BAR-03 cover the malting consequence); no separate finding here.
