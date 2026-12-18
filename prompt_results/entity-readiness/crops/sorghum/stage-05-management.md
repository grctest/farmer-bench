# Stage 5 — Management practices: best and worst

**Result: partially functional** (P gate partial: no sorghum replant trigger).
Gates E/R/X/F/O/S pass.

## Evidence matrix

| Claim | Exact source symbol | Class |
|---|---|---|
| 70,000 seeds/ac and 0.85 final stand reach realized yield | `crop-completion.ts#applyPlantCompletion` at `:1025-1026`: `yieldPopulationFactor = planterPopulationFactor × finalStandFraction` | source-verified — **resolved since prior audit** (prior SG-03 said canola-only) |
| Seedbed / downforce establishment | `engine/crop-interventions.ts#plantingSeedbedFactor`, `#downForceEstablishmentFactor`; used at `crop-completion.ts:1027-1044` | source-verified |
| Planter depth / 35 L/ha FS25 reference | `timing-curves.ts#PLANTER_DEPTH.sorghum` (1.5 in, 0.24 loss/in); `sorghum.json#fs25_reference_seed_rate` (35 L/ha, provenance-only) | source-verified |
| Pre-spraying scouting gate | `lat.md/crops.md` §Soil; `engine/application-constraints.ts#weedStageFromSeedbank`, `field-work-resistance.ts#sprayResistanceDecision` | source-verified (docs) |
| Label/PHI/REI | `tools/work-order-planning.ts#sprayLegalContextWithBuffer`, `SPRAY_HOURS_PER_TICK = 6`; `crop-interventions.ts#reiEntryOutcome` | source-verified |
| No-till refuses `till` | `engine/tillage-policy.ts#TILLAGE_FORBIDDEN_OPERATIONS`, `#tillageConflictReason`; `crop-operations.ts#applyFieldOperationCompletion` | source-verified |
| Calibrated combine settings | `engine/machinery.ts#COMBINE_SETTING_WINDOWS`; `harvest.ts#combineLossFromSettings` | source-verified |
| Header scope covers sorghum | `catalog/data/equipment.json:828` corn header `crop_scope` includes `sorghum`; `machinery.ts#headerCoversCrop`; `scheduler/machine-capability.ts:545` and `:946` accept it | source-verified |
| Residue/stubble plan | `MULCH_BONUS_CROPS` includes sorghum (stage 2); `crop-completion.ts#RESIDUE_FACTOR_BY_CROP.sorghum = 1.0` | source-verified |
| Replant rebinds seed/labour/machine | **No `REPLANT_TRIGGERS.sorghum`** → `crop-zones.ts:1889-1898` sets `replantRecommended = false` after crusting; `observability.ts:2751` reports `supported: false` | **defect SG-03** |

## Full trace

- **Public tools.** `plant_field`, `spray_field`, `till_field`/`start_work_order`,
  `harvest_field`, `fertilise_field`, `manage_harvest`, `scout_field`,
  `get_crop_protection_label`, `get_replant_status`, `configure_machine`,
  `activate_work_order`, `resume_work_order`.
- **Registration/availability.** Each is one registry entry; `plant_field` etc. bind
  resources or queue via `tools/registry-work-order-planting.ts#createPlantingWorkOrder`
  and `tools/registry-work-order-activation.ts#activateOperationWorkOrder`;
  `engine/scheduler/machine-capability.ts#machineCapabilityVerdict` shares the
  activation gate with dispatch.
- **Handlers.** `crop-operations.ts#applyFieldOperationCompletion` (till/lime/spray),
  `crop-completion.ts#applyPlantCompletion`, `crop-completion-harvest.ts#applyHarvestCompletion`.
- **Engine mutation.** Seed/labour/fuel/wear are consumed once on binding
  (`engine/scheduler/index.ts#runScheduler`); blocked work stays queued with a
  `pausedReason`/`needs_activation` path rather than being paid and forgotten
  (`scheduler/carry-over.ts#autoResumeDecision`, `#resumeConditionsMet`).
- **Scheduler/Night caller.** `engine/scheduler/index.ts#createSchedulerSystem`;
  `engine/machinery-system.ts#createMachinerySystem` resumes repaired orders.
- **Persisted state/invariants.** WorkOrder status/`effectData`, machine condition/
  `readyTick`, `FieldState.seedbedPrepared`, `.establishmentBonusPct`;
  `engine/scheduler/work-orders.ts#assertCoverageInvariants`.
- **Observation/alert.** `observe.ts` surfaces proposed orders as `work_order`
  alerts naming `activate_work_order`; a paused operator/breakdown alert names both
  `repair_machine` and `activate_work_order`; `get_replant_status` exposes triggers.
- **Ledger/NAV.** Work-order fuel/seed/labour costs post through
  `engine/scheduler/index.ts#postWorkOrderCosts` + `ledger.ts#postLedgerEntry`;
  machinery condition/resale feeds `scoring.ts#collectRawSums`.

## Defect

SG-03 (Medium): Sorghum crusting has no replant decision. The agronomy path still
records `crustLossPct` and an emerged-plant count, but `replantRecommended` is gated
by `hasReplantTriggerForCrop(cropId)`, whose `REPLANT_TRIGGERS` table omits sorghum.
An agent sees a thin stand but no `replant` recommendation or bound replant work order
for the defining "hot, dry, crust-prone" crop.
