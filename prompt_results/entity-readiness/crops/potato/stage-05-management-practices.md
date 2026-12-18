# Stage 5 — Management practices: best and worst

Verdict: **partially functional** (E/R/X/F/O/S pass; P partial). Evidence:
source-verified. Not runtime-probed.

## End-to-end trace

| Link | Current evidence |
|---|---|
| Public tool / schema | `plant_field`, `spray_field`, `fertilise_field`, `irrigate_field`, `harvest_field`, `start_work_order`/`activate_work_order`, `manage_sprayer`, `hire_contractor`, `build_root_storage`; generated schemas with `zoneId`/`zones[]`, `fieldId`, `cropId`, `machineId`, `implementId`, `varietyId`, `contractId`; hand-written closed schema for `build_structure` etc. |
| Registration / availability | `registry/field-work.ts#fieldWorkToolEntries` orders 11–24.9; `registry/scheduler.ts#schedulerToolEntries` (activate 12, pause 13, cancel 14, resume 45); `hire_contractor` gated by external-labor policy in `tools/registry.ts#availableToolsForState`. |
| Handler → engine mutation | `registry-work-order-planting.ts#createPlantingWorkOrder`, `registry-work-order-harvest.ts#createHarvestWorkOrder`, `registry-work-orders.ts#maybeActivateCropWorkOrder`, `crop-completion.ts#applyCropWorkOrderCompletion`, `crop-operations.ts#applySprayWorkOrder`. |
| Scheduler / Night caller | `scheduler/index.ts#runScheduler` binds machine/operator (or queues with `activate_work_order`), posts fuel/wear, gates crop completion; `machine-capability.ts#machineCapabilityVerdict` shared by activation and dispatch. |
| Persisted state / invariants | work orders with `effectData.kind = 'plant_crop'/'harvest_crop'`, `headerId`, `configuredHeaderId`, `status`; `field.cropStand`, `field.stoneLoad`, `field.plowRequiredNext`; `state/invariants` bind machine/status fields. |
| Observation / alert | `get_field_status`, `get_action_capacity`, `get_work_orders`; `withActivationView` keeps a proposal visible with `enablingTool: activate_work_order`; `WORK_WINDOW_CLOSED`, `PLOW_REQUIRED`, `CROP_SCOPE_MISMATCH` are specific rejections. |
| Ledger / NAV | seed/fuel/wear/sprayer/contractor costs posted once per order id through `ledger.ts#postLedgerEntry`; lot value flows to NAV. |

## Evidence matrix

| Claim | Source symbol | Class | Result |
|---|---|---|---|
| Prepared stone-free seedbed + seed rate + depth + hilling change persisted state | `crop-interventions.ts#plantingSeedbedFactor`/`#downForceEstablishmentFactor`, `timing-curves.ts#PLANTING_DEPTH` (`potato: optimalIn 4, lossPerIn 0.12`), `applyCropWorkOrderCompletion` | source-verified | live; seedbed bonus only on a same-year prepared bed |
| `potato_planter_4row` / `potato_harvester_2row` exist with `crop_scope: ['potato']` | `catalog/data/equipment.json` (lines 837, 864) | committed-artifact | present; both require 150 hp and are T2 specialist rows |
| Harvest scope rejects a generic harvester | `machine-capability.ts#machineCapabilityVerdict` root-crop branch: for potato/sugar_beet requires an owned bound scoped lifter or explicit header; `harvestImplementCoversCrop` checks `crop_scope` + `harvest` capability | source-verified | live (`IMPLEMENT_INCOMPATIBLE`, `enablingTool: buy_machine`) |
| Planter scope rejects a generic planter | `machine-capability.ts` lines 801–828: refuses a scoped planter only when its non-empty `crop_scope` excludes the ordered crop; emits `CROP_SCOPE_MISMATCH`. `planter_8row`/`planter_16row` have `crop_scope: []` (unrestricted) | source-verified | **partial** — see POT-M2 |
| Blocked work stays recoverable, not paid-and-forgotten | `registry-work-orders.ts#maybeActivateCropWorkOrder` leaves proposals with `workOrderId`/`workOrderStatus`/`enablingTool`; `scheduler/carry-over.ts` pause/resume/rebind | source-verified | live |
| Sprayer calibration / label / PHI / REI / changeover are real gates | `work-order-label-checks.ts#applySprayLabelChecks` (`PHI`,`REI`,`PLANT_BACK`,`BUFFER`,`CROP_UNLABELED`), `sprayer-hygiene.ts#changeoverReason`, `crop-interventions.ts#sprayCoverageEfficacy` | source-verified | live |
| Stone-heavy digger bruises tubers | `harvestQualityOverlay` (`diggerTypeId` not containing `potato` adds bruise), `harvestToInventory` handling bruise | source-verified | live |
| Out-of-calibration planter affects population | `machinery.ts#checkMachineConfigure`, `machinery-system#applyMachineOdometer`, `crop-completion.ts#applyCropWorkOrderCompletion` folds overdue planter population error | source-verified | live |

## Findings

- **POT-M2 (Medium)** — planter scope is only half-enforced; unrestricted generic
  planters are accepted for potatoes.

No runtime capacity/activation probe was performed; "queues with an actionable
activation path" is a source-level conclusion only.
