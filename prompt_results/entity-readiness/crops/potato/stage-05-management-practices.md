# Stage 5 — Management practices: best and worst

Interventions and label gates persist state, and harvest implement scope is enforced; the potato planter's crop scope is not gated at work-order binding, and a fungicide's timing is not checked against the blight window.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| Seedbed/downforce/spray efficacy/REI change persisted state | source-verified | PASS | `crop-interventions.ts#plantingSeedbedFactor#downForceEstablishmentFactor#sprayCoverageEfficacy#reiEntryOutcome`; `agronomy.ts`/`crop-operations.ts` callers |
| Label/PHI/REI compliance gates spraying | source-verified | PASS | `application-constraints.ts#checkApplicationLabel`; `work-order-label-checks.ts#applySprayLabelChecks#BLOCKING_LABEL_REASONS`; `crop-completion.ts:895-904` PHI violation → `sample` |
| `potato_harvester_2row` scope enforced; generic harvester rejected | source-verified | PASS | `equipment.json:746-764` (kind specialist, harvest, crop_scope potato); `machine-capability.ts#harvestImplementCoversCrop#machineCapabilityVerdict:142-218`; `registry-work-order-activation.ts:816-849` |
| `potato_planter_4row` enforced over generic planter | source-verified | FAIL (scope not gated for plant) | `equipment.json:719-743` crop_scope potato; `crop_scope` readers only at `machine-capability.ts:56,171` (harvest) and `machinery-configure.ts:125` (configure); plant binding checks only capabilities (`checkMachineConfigure:463`) |
| Blocked work remains recoverable (queue/activate) | source-verified | PASS | `registry-work-orders.ts#maybeActivateCropWorkOrder`; `scheduler/carry-over.ts#autoResumeDecision`; `observe-alerts.ts#noticeEnablingTool` |
| Calibration (planter/sprayer) changes persisted outcome | source-verified | PASS | `registry-work-order-planting.ts:171-183` warnings + establishment; `machinery.ts#COMBINE_SETTING_WINDOWS#combineRotorLossPct`; `crop-interventions.ts#sprayCoverageEfficacy` |

## Full trace

- **Public tool/action + exact schema.** `plant_field`, `spray_field`, `harvest_field`, `configure_machine`, `manage_sprayer`, `activate_work_order`, `repair_machine`. Schemas via `registry.ts:380-429`; `REQUIRED_TOOL_ARGS` at `:262-277`.
- **Registration/availability predicate.** Unique registrations; `availableToolsForState:498`. Machine binding validation in `registry-work-order-activation.ts#resolveMachineBinding:753-883` and `machine-capability.ts#machineCapabilityVerdict:68`. No catalog `crop_scope` check for `plant` orders (only `harvest` and explicit header configure).
- **Handler.** `createPlantingWorkOrder`/`createHarvestWorkOrder`/`createSprayWorkOrder` → scheduler completion → `applyCropWorkOrderCompletion:1397`; machine state stamped on activation (`checkMachineConfigure:463`).
- **Engine mutation.** Planting fitness/establishment (`crop-completion.ts:490-540`), stone dockage (`:915-919`), spray coverage/label efficacy (`crop-operations.ts#applySprayWorkOrder`), combine settings loss (`harvest.ts#combineLossFromSettings`), grade persisted on lot (`:1168-1181`).
- **Scheduler/Night caller.** `createSchedulerSystem`/`runScheduler` executes orders, gates completion on machine/operator/trafficability (`scheduler/index.ts:552,725`); `autoResumeDecision` called by night scheduler.
- **Persisted state + invariants.** `workOrders[].machineId/operatorId/effectData`, machine `headerId/attachmentId/configure`, `field.sprayApplications/rei`, `stoneLoad`; invariants couple operation↔effectData and validate machine bounds.
- **Observation/alert.** `buildObservation` publishes proposed-order alerts naming `activate_work_order`, breakdown recovery alerts naming `repair_machine` (`observe.ts`), `get_field_status` exposes `sprayApplications`, `rei`, `stoneLoad`, `plowRequiredNext` (`observability.ts:308-325`).
- **Ledger/NAV settlement.** Work-order fuel/wear/prices posted by scheduler (`scheduler/index.ts`), agronomy charges (`agronomy-charges.ts`), spray/lime product cost posted at completion; lot value carries quality factors into NAV.
- **Exact source symbols.** `engine/crop-interventions.ts#plantingSeedbedFactor#downForceEstablishmentFactor#sprayCoverageEfficacy#reiEntryOutcome`, `engine/application-constraints.ts#checkApplicationLabel`, `engine/scheduler/machine-capability.ts#machineCapabilityVerdict#harvestImplementCoversCrop`, `engine/machinery.ts#checkMachineConfigure#headerCoversCrop`, `tools/registry-work-order-activation.ts#resolveMachineBinding`, `tools/registry/machinery-configure.ts#configureMachine`, `tools/work-order-label-checks.ts#applySprayLabelChecks`.
- **Evidence class.** Source-verified wiring; machine catalog committed-artifact; runtime not re-probed.

## Gate notes

Exposed/Reachable/Executed PASS. Effective PARTIAL (planter scope ungated; blight window untimed). Observable PASS. Settled PASS. Repeatable PASS. F-04 (High), F-05/Machine-scope note folded here.

## Stage verdict

**Partially functional.** Harvest scope and label/PHI gates are real; the crop-scoped planter and the timed protectant window are not enforced.
