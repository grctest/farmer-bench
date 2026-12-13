# Stage 5 - Management practices: best and worst

**Stage verdict: Partially functional (source-verified).**
**Evidence basis:** source-only; runtime **not re-probed**.

## Intended reality

Best practice is a prepared stone-free seedbed at 2,200 lb/ac seed pieces with correct depth and hilling,
`potato_planter_4row`, scouting, timed blight sprays, label/PHI/REI compliance and a plow booked for next
season. Worst practice is planting into a wet/frozen seedbed, forcing an untrafficable field, an
out-of-calibration planter or sprayer, using a generic planter, or harvesting with a stone-heavy digger.
Each intervention must change persisted state, blocked work must stay recoverable, and the crop-scoped
machines must be enforced rather than accepted by any planter/harvester.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Seedbed / downforce | `src/farmbench/engine/crop-interventions.ts#plantingSeedbedFactor`, `#downForceEstablishmentFactor` | source-verified |
| Spray coverage / drift / REI | `crop-interventions.ts#sprayCoverageEfficacy`, `#applySprayDriftComplaints`, `#reiEntryOutcome` | source-verified |
| PHI at harvest | `src/farmbench/engine/crop-completion-harvest.ts` PHI scan -> `phiViolated` -> sample grade |
| Fungicide timing | `src/farmbench/engine/crop-quality.ts#potatoBlightTimingAdjustment`, `#potatoBlightProtectantWindow`; `fungicideSprayedAtHead` not used for potato |
| Harvest needs crop-scoped lifter | `src/farmbench/engine/scheduler/machine-capability.ts` root-crop gate (`rootCrop` requires a bound scoped implement/header) | source-verified |
| Planting accepts generic planter | `machine-capability.ts` scoped-planter check only constrains non-empty `crop_scope`; `catalog/data/equipment.json` `planter_8row` scope `[]` | source-verified (POT-04) |
| Stone/bruise at harvest | `crop-completion-harvest.ts` (`stoneLoad`, `stoneDockage`, `harvestToInventory` handling bruise for potato) | source-verified |
| Plow next season | `plowRequiredNext` set at harvest, cleared by till, held at plant | source-verified |
| Recoverable blocked work | `src/farmbench/engine/scheduler/carry-over.ts#setResumeConditions`, `#autoResumeDecision`; activation view | source-verified |
| Interventions persist | `crop-completion.ts`, `crop-operations.ts` write stand/soil/residue | source-verified |

## End-to-end trace

- **Public tool/action:** `plant_field`, `spray_field`, `harvest_field`, `create_work_order`/`activate_work_order`, `configure_machine`.
- **Schema/registration/availability:** `fieldWorkToolEntries`, `schedulerToolEntries`, `machinery-configure.ts`.
- **Handler:** `createPlantingWorkOrder`, `createOperationWorkOrder`, `createHarvestWorkOrder`;
  `applyCropWorkOrderCompletion`.
- **Engine mutation:** stand population/quality, spray damage, bruise, stone dockage, `plowRequiredNext`.
- **Scheduler/Night caller:** `createSchedulerSystem`; combine loss Night pass.
- **Persisted state/invariants:** work order + effect data, field/stand, machinery.
- **Observation/alert:** activation view, plow alert, work-window codes, blight window.
- **Ledger/NAV settlement:** fuel/wear, seed and product consumption, lot value.

## Discrepancies

- **POT-04 (Medium):** a generic planter is accepted for potato planting even though the crop-scoped
  `potato_harvester_2row` is enforced on the harvest side.
