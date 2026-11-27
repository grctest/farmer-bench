# Stage 2 — Work enabled and compatibility (field binding, scope)

**Stage verdict: Not functional (pivot-specific).** The `irrigate_run` and `winterise_irrigation` capabilities are catalog data only: no handler reads them, and no state binds a pivot to a field. Any delivered, non-grounded machine plus an operator can run an irrigation order on any field [S].

## Evidence matrix

| Claim | Evidence class | Source / symbol | Result |
|---|---|---|---|
| Capabilities published on catalog row | source-verified | `equipment.json:454`; `catalog/equipment.ts#EQUIPMENT_OPERATIONS:15-16` | Pass |
| `checkMachineConfigure` binds pivot only to its installed field | source-verified | `engine/machinery.ts#checkMachineConfigure:463-524` compares power/capabilities only; no field argument | **Fail (IP-03)** |
| Irrigation order names the field | source-verified | `tools/registry-work-orders.ts#createIrrigateWorkOrder:1215-1219` (`fieldId` from caller, validated against `state.fields`) | Pass |
| Bound machine must hold `irrigate_run` capability | source-verified | `tools/registry-work-order-activation.ts:852-869` calls `checkMachineConfigure` with `implementCapabilities` of an *attachment*; capability check is skipped when no attachment is supplied (`machinery.ts:498-503`) | **Fail (IP-01)** |
| Pivot A cannot irrigate field B without reinstall | source-verified | `land-state.ts#MachineState:28-81` has no `fieldId`; `configure_machine` stamps attachment/header/weight only (`tools/registry/machinery-configure.ts:315-334`) | **Fail (IP-03)** |
| `irrigate_run` work order changes field water | source-verified | `crop-completion.ts:1422-1426` → `water-rights.ts#applyIrrigateCompletion:905-1144` | Pass (generic) |
| `winterise_irrigation` names the field | source-verified | `registry-work-orders.ts#createWinteriseIrrigationWorkOrder:1312-1342` | Pass |
| `winterise_irrigation` binds a pivot | source-verified | `registry-work-orders.ts:1385-1408` completes synchronously with no machine/operator | **Fail (IP-06)** |

## Full trace

- **Public tool/action + schema.** `irrigate_field` (`field_work`, `irrigate`, `M/A/E`, `tools/registry/field-work.ts:140-148`); schema `input-schema-fallbacks.json#tools.irrigate_field` (`field_id`, `mm`/`depthMm`/`depth_mm`, `machine_id`, `operator_id`, `winterised`; camelCase aliases via `COMMON_TOOL_ARG_KEYS`). It does **not** advertise `growthStage`/`uniformityPct` although the handler reads them — `IP-08`. `winterise_irrigation` (`:251-261`), schema `#tools.winterise_irrigation`. `configure_machine` (`machinery`, `configure`, `M/A/E`, `registry/machinery-configure.ts:19-28`), schema `#tools.configure_machine` (`attachmentId`, `headerId`, `options`, `implementWeightKg`, …) with a hand-written handoff but no field key.
- **Registration/availability.** All in `TOOL_REGISTRY` once; `availableToolsForState` phase-gated only. `createIrrigateWorkOrder` requires `mm ∈ (0,100]` and `acres ≤ field.acres` (`registry-work-orders.ts:1220-1257`).
- **Handler.** `irrigate_field` → `createIrrigateWorkOrder` (`:1210-1309`) → `maybeActivateCropWorkOrder(requireRunnable:true)`; `activate_work_order` resolves `machineId` from state, checks null/grounded/delivered (`:107-149`) and `checkMachineConfigure` (`:852-869`), but never checks the bound machine's `equipmentId.capabilities` for `irrigate_run`.
- **Engine mutation.** Irrigation order records `operation:'irrigate_run'`, `effectData.kind:'irrigate_field'`, `fieldId`, `acres`, `mm`. `applyIrrigateCompletion` mutates `state.fields[i].soil.waterMm`, `state.water.rights[].usedMl`, `state.water.irrigationEvents`.
- **Scheduler/Night caller.** `runScheduler` (`engine/scheduler/index.ts:369`) progresses active orders; `irrigate_run` maps to `machine_operator` specialty (`:226`); completion at `:1660-1689` calls `applyCropWorkOrderCompletion` → `applyIrrigateCompletion`. Night machinery wear/fuel pass runs only for `active` orders with `lastProgressTick === clock.ticks` (`machinery-system.ts:160-167`).
- **Persisted state + invariants.** `WorkOrderState.machineId` bound at activation; `assertStateInvariants` requires active/reserved orders bind machine and operator (`invariants.ts:462-465`) and couples `operation`/`effectData.kind` for `winterise_irrigation` (`:476-490`). No machine↔field seam is validated.
- **Observation/alert.** `get_machinery_status` shows `attachmentId`/`headerId` but no field; `get_work_order_resume` and observation `work_order` alerts surface paused/proposed orders (`observe.ts` per `lat.md/tools.md:24`).
- **Ledger/NAV settlement.** None at binding; settlement occurs on completion (stage 9/10).
- **Exact source symbols.** `tools/registry/field-work.ts#fieldWorkToolEntries`; `tools/registry-work-orders.ts#createIrrigateWorkOrder#createWinteriseIrrigationWorkOrder`; `tools/registry-work-order-activation.ts#activateWorkOrder#resolveMachineBinding`; `engine/machinery.ts#checkMachineConfigure`; `engine/water-rights.ts#applyIrrigateCompletion#applyWinteriseCompletion`; `engine/crop-completion.ts#applyCropWorkOrderCompletion`.

## Gate assessment

Exposed Pass · Reachable Pass · Executed Pass (generic) · Effective **Fail** · Observable **Fail (field identity)** · Settled Pass · Repeatable Pass (generic).

## Finding links

`IP-01`, `IP-03`, `IP-06`, `IP-08`. All **source-verified**.
