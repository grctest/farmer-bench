# Stage 2 — Work enabled and compatibility (power, mount, operator, crop scope)

**Stage verdict: Fully functional**

## Trace

| Aspect | Current source | Evidence class |
|---|---|---|
| Public tool / action | `manage_forage {action:'schedule', operation:'bale_forage'|'mow_forage'|'rake_forage'}` (field_work, order 24.85, M/A/E) and `createOperationWorkOrder` / `activate_work_order`. `configure_machine` (machinery-configure.ts, order 47.5, M/A/E) binds attachment/header. | source-verified |
| Registration / availability | `FORAGE_OPERATIONS = ['mow_forage','rake_forage','bale_forage']` distinct; `bale_straw` is a separate work-order operation in `WORK_ORDER_OPERATIONS`; no alias collapses straw and forage. `bale_forage` requires `effectData.kind === 'forage_field'` (ENABLING_TOOL_REQUIRED → `manage_forage`); `bale_straw` requires surface residue (`NO_RESIDUE`). | source-verified |
| Handler | `registry-work-order-forage.ts#forageToolEntries` (`manage_forage schedule`); `registry-work-orders.ts#createOperationWorkOrder` (operation gates at ~1137–1182); `registry-work-order-activation.ts#activateOperationWorkOrder`. | source-verified |
| Engine mutation | `scheduler/work-orders.ts#createWorkOrder`, `#activateWorkOrder` (optional `ActivationCapabilityVerdict`); `scheduler/machine-capability.ts#machineCapabilityVerdict`. | source-verified |
| Scheduler / Night caller | `scheduler/index.ts#runScheduler` / `createSchedulerSystem` dispatch only capability-verified orders; `machineCapabilityVerdict` is shared by activation and dispatch. | source-verified |
| Persisted state / invariants | `state.workOrders[]` with `machineId`, `operatorId`, `attachmentId`, `effectData`, `trafficOverride`; `assertStateInvariants` checks bound machine/operator and operation/`effectData.kind` coupling. | source-verified |
| Observation / alert | `buildObservation` publishes proposed orders naming `activate_work_order` with machine/operator; `capacity.ts#capacityTruthView` publishes governing constraint (`tractor`, `implement`, `crop-scope`, `fuel-buffer`, `crew`). | source-verified |
| Ledger / NAV | Binding charges 0.5 h attach/switch time via `machinery-configure.ts` (`updateWorkerDay` + `switchHoursPending`/distance) and posts fuel/wear at completion via `postWorkOrderCosts`. | source-verified |

## Gate assessment

- **Exposed** ✅ — distinct registry entries; catalog carries both capabilities; one canonical tool per operation, no shadow registration (`TOOL_BY_NAME` throws on duplicates).
- **Reachable** ✅ — a 75 hp tractor exists at opening; `PREREQUISITE` for mow on a cutable stand; `ENABLING_TOOL_REQUIRED` for a generic bale_forage order; `NO_RESIDUE` for bale_straw without residue; operator gate via `workerAvailable`/qualification.
- **Executed** ✅ — `checkMachineConfigure` refuses a tractor below `required_power_hp = 75` with reason "implement needs 75 hp but the power unit offers X hp" (`IMPLEMENT_INCOMPATIBLE`, data.reason specific); `machineCapabilityVerdict` enforces the same for attachment and bare-implement binding; a bare baler cannot self-power an order.
- **Effective** ✅ — attach/switch `ATTACH_SWITCH_HOURS = 0.5` and `SWITCH_TRAVEL_KMH = 8` charged; 1.5 m catalog width drives `planOperationCapacity` (caller width echoed ignored when changed).
- **Observable/recoverable** ✅ — rejection codes + enabling tools (`configure_machine`, `manage_forage`, `activate_work_order`) surfaced.
- **Settled/durable** ✅ — work order persists binding; invariants check coupling.
- **Repeatable** ✅ — rebind after repair/resume re-runs the same capability verdict.

## Evidence matrix

| Check | Result | Source |
|---|---|---|
| Power floor | required 75 hp, reason string specific | `machinery.ts#checkMachineConfigure:918–926`; `machine-capability.ts:781–797` |
| Capability per operation | `implementCapabilities.includes(operation)` | `machinery.ts#checkMachineConfigure:928–938`; `machine-capability.ts:769–779` |
| Attach/switch cost | 0.5 h + 8 kph switch trip | `machinery.ts#ATTACH_SWITCH_HOURS`, `#SWITCH_TRAVEL_KMH`; `machinery-configure.ts:743–768` |
| Capacity from catalog | width 1.5 m when implement row resolved | `registry-work-orders.ts#planOperationCapacity:625–707` |
| Bale_forage plan gate | `ENABLING_TOOL_REQUIRED` → manage_forage | `registry-work-orders.ts:1137–1150` |
| Bale_straw residue gate | `MIN_BALE_RESIDUE_KG_HA`, `NO_RESIDUE` | `registry-work-orders.ts:1167–1182` |

Back to the [pack index](README.md).
