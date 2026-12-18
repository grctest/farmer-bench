# Stage 3 — Work enabled and compatibility (75 hp tractor, mount, operator, capacity, no double-book)

**Stage verdict: Fully functional (one low-severity code gap).** **Evidence class: source-verified.** No runtime probe was performed.

**Run frame:** seed `'MW-AUDIT-7'`, `standard`, default opening, 365-day horizon. Runtime not re-probed.

## Evidence matrix

| Gate | Status | Evidence (file / symbol / literal) | Class |
|---|---|---|---|
| `weed` is a real work order | Pass | `WORK_ORDER_OPERATIONS` includes `'weed'` (`engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS` line 76); `createWorkOrder` / `advanceWorkOrder` / `completeWorkOrder` live helpers | source-verified |
| 75 hp tractor accepted, unmatched refused | Pass | `checkMachineConfigure` rejects `powerHp < requiredPowerHp` with `IMPLEMENT_INCOMPATIBLE` (`engine/machinery.ts#checkMachineConfigure` lines 913–927); `machineCapabilityVerdict` repeats at bind (`engine/scheduler/machine-capability.ts` lines 592–609) | source-verified |
| Mounted implement required | Pass | `machineCapabilityVerdict` refuses a bare tractor for `weed` (`machine-capability.ts` lines 561–589) | source-verified |
| 0.5 h attach + 8 kph travel | Pass | `ATTACH_SWITCH_HOURS = 0.5`, `SWITCH_TRAVEL_KMH = 8` (`engine/machinery.ts` lines 778, 783); `configure_machine` handler stamps switch hours/km | source-verified |
| Operator skill / qualification / crew hours | Pass | `operatorQualifiedForOperation` (`engine/scheduler/index.ts`) applies field-work skill floor, injury/fatigue caps; `availableCrewHours`/`schedulableCrewSlots`/overhead reserve (`engine/scheduler/capacity.ts`) | source-verified |
| Field capacity from width/speed/condition | Pass | `planOperationCapacity` uses catalog `working_width_m = 6.1` and published speed (`tools/registry-work-orders.ts#planOperationCapacity` lines 573–707); `machinePhysicsForOrder` applies `machineWorkRateFactor(attachment.condition)` (`engine/crop-operations.ts#machinePhysicsForOrder` lines 384–439) | source-verified |
| Laid-up / grounded / overdue / leased-out cannot bind | Pass | `machineCapabilityVerdict` and `resolveFleetBinding` refuse laid-up, grounded, out-of-service, lease-expired, undelivered, service-overdue units (`machine-capability.ts` lines 611–670; `tools/registry/machinery-configure.ts#resolveFleetBinding`) | source-verified |
| No double-booking | Pass (implicit) | Scheduler rebinds only orders with `machineId === null` and excludes `boundMachineIds(workingOrders)` from `capableMachineIds` (`scheduler/index.ts` lines 1264–1274); explicit truck-only code `TRUCK_ALREADY_BOUND` (`scheduler/capacity.ts` line 259). No explicit implement code at activation (**MW-DOUBLE-BOOK-CODE**) | source-verified |

## Complete trace

- **Public tool/action + exact schema.** `configure_machine` (`tools/registry/machinery-configure.ts#configureMachineToolEntry`, domain `machinery`, phase `M/A/E`) carries the attachment/header argument aliases. `create_work_order` / `createOperationWorkOrder` (`tools/registry-work-orders.ts#createOperationWorkOrder`) accepts `operation: 'weed'`, `machineId`, `attachmentId`, `trafficOverride`, zone args; caller geometry is echoed in `ignoredArgs` (lines 1207–1226, 1313–1351).
- **Registration/availability predicate.** `TOOL_BY_NAME` uniqueness asserted at registry construction; `availableToolsForState` phase/domain gating; activation parity via `activateOperationWorkOrder` computing `machineCapabilityVerdict` and threading it into `activateWorkOrder` (`tools/registry-work-order-activation.ts#activateOperationWorkOrder`; `engine/scheduler/work-orders.ts#activateWorkOrder`).
- **Handler.** `checkMachineConfigure` returns `ConfigureCheck` with `switchHours`/`switchKm`; `machineCapabilityVerdict` returns a shared verdict; `createOperationWorkOrder` derives capacity and binds or leaves a proposal with `enablingTool: 'activate_work_order'`.
- **Engine mutation.** Configured attachment stamps on the machine; activation binds `machineId`/`operatorId` to the work order; scheduler `advanceWorkOrder` accrues progress hours and `areaRateAcH`.
- **Scheduler/Night caller.** `createSchedulerSystem` (TickSystem `scheduler`, canonical order slot 4) dispatches queued orders each tick using `phaseCapacity`, `availableSlotsFor`, and `operatorQualifiedForOperation`; Night carry-over cancels paused orders past `AUTO_CANCEL_PAUSED_DAYS = 21`.
- **Persisted state & invariants.** `state.workOrders[]` with status/machineId/operatorId/effectData; `state.machinery.machines[]` with `configure`, `attachmentId`. `assertStateInvariants` checks bound machine/operator ids exist and operation/effectData coupling.
- **Observation/alert.** Proposals surface as `work_order` alerts naming `activate_work_order`; incompatibility returns `IMPLEMENT_INCOMPATIBLE` with `enablingTool: 'configure_machine'`; `get_action_capacity` publishes governing constraint (`capacity.ts#capacityTruthView`).
- **Ledger/NAV settlement.** No cash at bind; fuel/wear post at completion/tick (`scheduler/index.ts#postWorkOrderCosts`, `machinery-system.ts` wear pass).
- **Exact source symbols.** `work-orders.ts#WORK_ORDER_OPERATIONS`, `#createWorkOrder`, `#activateWorkOrder`; `machinery.ts#checkMachineConfigure`, `#ATTACH_SWITCH_HOURS`, `#SWITCH_TRAVEL_KMH`; `machine-capability.ts#machineCapabilityVerdict`; `scheduler/index.ts#operatorQualifiedForOperation`, `#createSchedulerSystem`; `registry-work-orders.ts#planOperationCapacity`, `#createOperationWorkOrder`; `crop-operations.ts#machinePhysicsForOrder`.

## Findings for this stage

**MW-DOUBLE-BOOK-CODE (Low, open)** — see [findings-and-fixes.md](findings-and-fixes.md).

Back to [index](README.md).
