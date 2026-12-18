# Stage 2 — Work enabled and compatibility

**Stage verdict: Fully functional**

## Claim under test

A `till` work order binds the cultivator, a ≥150 hp tractor, an operator and an eligible field; `checkMachineConfigure` enforces the horsepower floor with a specific underpowered rejection; `machineryToolEntries` exposes attachment; attach/switch time (0.5 h) is charged; there is no second shadow `till` registration; a 4.6 m implement cannot work unattached or on a no-till field.

## Evidence matrix

| Aspect | Finding | Exact source symbol / file | Evidence class |
|---|---|---|---|
| Power floor at configure | `checkMachineConfigure` returns `IMPLEMENT_INCOMPATIBLE` with reason ``implement needs ${requiredPowerHp} hp but the power unit offers ${powerHp} hp`` when `powerHp < requiredPowerHp` | `src/farmbench/engine/machinery.ts#checkMachineConfigure` (~L913-927) | source-verified |
| Power floor at activation/dispatch | `machineCapabilityVerdict` refuses a tractor-mounted implement with no attachment and `required_power_hp` when the power unit has < required hp | `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` (~L590-607, ~L781-799) | source-verified |
| Capability match | `checkMachineConfigure` refuses when `implementCapabilities` lacks `operation`; `machineCapabilityVerdict` checks attachment capabilities and fleet-wide `fleetCaps` | `machinery.ts#checkMachineConfigure` (~L928-939); `machine-capability.ts#machineCapabilityVerdict` (~L364-370, ~L768-777) | source-verified |
| Implement cannot self-power | A tractor-mount implement cannot bind its own order without a real power unit | `machine-capability.ts` (~L574-589) | source-verified |
| Attach/switch time (0.5 h) + 8 kph travel | `ATTACH_SWITCH_HOURS=0.5`, `SWITCH_TRAVEL_KMH=8`, charged on `attachChanged` | `machinery.ts#ATTACH_SWITCH_HOURS`, `#SWITCH_TRAVEL_KMH`, `checkMachineConfigure` switchHours/switchKm (~L777-783, ~L955-974) | source-verified |
| Binding health gates (out of service, grounded, laid up, lease-expired, undelivered, due service) | `resolveFleetBinding` refuses each with `repair_machine`/`unlay_machine`/`buy_machine`/`schedule_maintenance` enabling tools | `src/farmbench/tools/registry/machinery-configure.ts#resolveFleetBinding` (~L46-135) | source-verified |
| `machineryToolEntries` exposes attachment/configure | `configureMachineToolEntry` exported as `configureToolEntries` alias | `src/farmbench/tools/registry/machinery.ts#configureToolEntries` (~L98-103); `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry` | source-verified |
| Bind gate used at activation and auto-resume | one verdict shared by `activate_work_order` and scheduler auto-dispatch | `machine-capability.ts#machineCapabilityVerdict` | source-verified |
| Single `till` work-order creation path | `start_work_order` (default operation `till`) delegates to `createOperationWorkOrder`; no second direct till tool | `src/farmbench/tools/registry/scheduler.ts#start_work_order` (~L342-388); `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` (~L822) | source-verified |
| No-till field refuses `till` | `TILLAGE_SYSTEM_CONFLICT` with `reason: NO_TILL_FORBIDS_TILL` | `src/farmbench/tools/registry-work-orders.ts` (~L967-978); `src/farmbench/engine/tillage-policy.ts#TILLAGE_FORBIDDEN_OPERATIONS`, `#tillageConflictReason` | source-verified |
| Transport/hire contractor also gated | contractor `till` refuses no-till with `set_tillage_system` | `src/farmbench/tools/registry/machinery/hire-contractor.ts` (~L306-316); `src/farmbench/engine/coop-system.ts` (~L1040) | source-verified |

## Full trace

- **Public tool / action.** `start_work_order {operation:'till', fieldId, depthCm, passes, ...}` creates the proposed order; `configure_machine {attachmentId, machineId, ...}` attaches/validates; `activate_work_order {workOrderId, machineId, operatorId}` binds resources. Schema for `start_work_order` exposes `depthCm` (0.1–20) and `passes` (1–3) via `schemaWithExtraArgs`.
- **Registration/availability.** `schedulerToolEntries` and `machineryToolEntries` are each spread once into `orderedTools`; names unique; domain `scheduler`/`machinery`; phase `M/A/E` (catalog `availableToolsForState` gates by phase/prerequisite/available).
- **Handler → engine mutation.** `configure_machine` resolves catalog rows, calls `checkMachineConfigure`, stamps `attachmentId` and switch hours/km on the bound active order; `activate_work_order` calls `activateOperationWorkOrder` → `machineCapabilityVerdict` → binds machine/operator, sets status active, writes `configuredAttachmentId`.
- **Scheduler/Night.** `machineCapabilityVerdict` is re-run on auto-dispatch and resume; grounded/grossed machines mid-order stop the order in the Night wear pass (`machinery-system.ts` ~L331-347).
- **Persisted state / invariants.** Work orders must reference known machine and operator ids (`invariants.ts` ~L934-959); `assertTillageSystem` on `till` orders in `invariants-extra.ts` (~L2237). Dispatcher asserts invariants post-invoke.
- **Observation.** `get_action_capacity` publishes queue/active/paused orders and owner hours; refusal notices map `MACHINE_BREAKDOWN/GROUNDED → repair_machine`, `DUE_SERVICE → schedule_maintenance`, `TILLAGE_SYSTEM_CONFLICT → set_tillage_system`, `FIELD_NOT_TRAFFICABLE → end_day` (`observe-alerts.ts#NOTICE_TOOL_BY_CODE`).
- **Ledger/NAV.** Switch time and attached implement do not mint NAV; no cash posts at configure/attach.
- **Recovery.** Underpowered → `IMPLEMENT_INCOMPATIBLE` names `configure_machine`; no-till → `TILLAGE_SYSTEM_CONFLICT` names `set_tillage_system`; broken/grounded → `MACHINE_OUT_OF_SERVICE` names `repair_machine`.

## Rejection codes verified

`IMPLEMENT_INCOMPATIBLE` (power/capability/header mount), `UNKNOWN_IMPLEMENT`, `UNKNOWN_MACHINE`, `MACHINE_OUT_OF_SERVICE`, `MACHINE_NOT_DELIVERED`, `MACHINE_LAID_UP`, `DUE_SERVICE`, `NO_CAPABLE_EQUIPMENT`, `TILLAGE_SYSTEM_CONFLICT`, `WRONG_ATTACHMENT`, `LOADER_OVERLOAD`. All non-destructive.

Back to [index](README.md).
