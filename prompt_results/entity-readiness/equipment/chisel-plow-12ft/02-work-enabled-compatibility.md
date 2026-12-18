# Stage 2 — Work enabled and compatibility (`till` + 150 hp tractor)

**Stage verdict: Fully functional.** Evidence: source-verified; no runtime probe.

## Claim under test

A `till` work order must bind the plow, a tractor of at least 150 hp, an operator and an eligible field. `checkMachineConfigure` enforces the horsepower floor with a specific rejection; `machineryToolEntries` exposes the attachment; 0.5 h attach/switch time is charged; no second shadow `till` registration exists; the 3.7 m plow cannot work unattached or on a field that forbids tillage.

## Evidence matrix

| Gate | Evidence | Source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | `till` is one of `EQUIPMENT_OPERATIONS`; the plow's only capability is `till`; `configure_machine` is aliased (not duplicated) as `configureToolEntries` | `catalog/equipment.ts#EQUIPMENT_OPERATIONS` L8–30; `tools/registry/machinery.ts#configureToolEntries` L94–103 | source-verified | Pass |
| Reachable | `machineCapabilityVerdict` is shared by activation tool and dispatch; a 150 hp tractor exists and `parseEquipmentCatalog#assertNoOrphanImplements` proves a compatible chain at load | `engine/scheduler/machine-capability.ts#machineCapabilityVerdict`; `catalog/equipment.ts` L261–280 | source-verified | Pass |
| Executed | HP shortfall returns `IMPLEMENT_INCOMPATIBLE` with the needed/available hp; a tractor-mounted implement with no separate power unit is refused; grounded/leased/laid-up units are refused | `engine/machinery.ts#checkMachineConfigure` L913–927; `machine-capability.ts` L565–610, L185–196 | source-verified | Pass |
| Effective | An attached implement's own condition governs soil work via `machineWorkRateFactor`; `ATTACH_SWITCH_HOURS = 0.5` and `SWITCH_TRAVEL_KMH = 8` charge attach/travel | `engine/crop-operations.ts#machinePhysicsForOrder` L433–438; `machinery.ts` L778, L783, L955–974 | source-verified | Pass |
| Observable | Incompatibility codes carry `enablingTool: 'configure_machine'` (or `repair_machine` when grounded) | `machine-capability.ts` L586, L607, L193 | source-verified | Pass |
| Repeatable | Registry name index throws on duplicates, so no shadow `till` tool can be registered | `tools/registry.ts#TOOL_BY_NAME` L908–912 | source-verified | Pass |

## Complete trace

- **Public tool / action + schema:** `createOperationWorkOrder` (`tools/registry-work-orders.ts`) for `operation: 'till'`, `configure_machine` (backed by `tools/registry/machinery-configure.ts#configureMachineToolEntry`, re-exported as `configureToolEntries` at `tools/registry/machinery.ts` L103), `activate_work_order` (`tools/registry-work-order-activation.ts#activateOperationWorkOrder`).
- **Registration / availability predicate:** `machineCapabilityVerdict` (shared) checks catalog capability, mount and `required_power_hp`; `activateOperationWorkOrder` threads that verdict into `activateWorkOrder` so direct tool activation and scheduler dispatch agree (lat.md `scheduler#Activation parity`).
- **Handler:** `checkMachineConfigure` L849–981: HP gate L913–927, capability gate L928–939, attach/switch-hour computation L955–974.
- **Engine mutation:** configure stamps the attachment on `MachineState.configure`; work-order binding persists `machineId`/`configuredAttachmentId` and `areaRateAcH`.
- **Scheduler / Night caller:** `engine/scheduler/index.ts#createSchedulerSystem` dispatches against the same verdict; `machineGrounded` at `machine-capability.ts` L185 pauses below condition 40.
- **Persisted state / invariants:** bound machine and operator are unique-id checked by `assertStateInvariants` (`engine/state/invariants.ts`); operation/`effectData.kind` coupling is validated there.
- **Observation / alert:** `IMPLEMENT_INCOMPATIBLE` carries reason "implement needs 150 hp but the power unit offers N hp" plus `enablingTool: 'configure_machine'`.
- **Ledger / NAV:** 0.5 h attach time is charged as owner/worker hours and 8 kph switch travel distance feeds the odometer; no separate cash mint.
- **Exact source symbols:** `machinery.ts#checkMachineConfigure`, `#ATTACH_SWITCH_HOURS`, `#SWITCH_TRAVEL_KMH`; `scheduler/machine-capability.ts#machineCapabilityVerdict`; `tools/registry/machinery.ts#configureToolEntries`; `registry.ts#TOOL_BY_NAME`.

## Source-derived arithmetic

`required_power_hp = 150` and `power_hp = null` on the implement; an underpowered tractor (e.g. 75 hp) fails the L918 comparison (`powerHp < requiredPowerHp`). `checkMachineConfigure` returns `switchHours = 0.5` when `nextAttachmentId !== currentAttachmentId` and `switchKm = round(0.5 × 8 × 100)/100 = 4 km` with no caller speed. These are pure-function results from current source, not a dispatched call.

## Resolved since prior audit

- The design-prompt symbol `configureToolEntries` resolves to a single alias of `configureMachineToolEntry` (L94–103), explicitly documented not to register twice — no shadow registration exists.

## Findings

None open in this stage. The no-till *booking* refusal is verified here and its execution-time gap is tracked as CH-NOTILL-TIMING in [stage 9](09-enterprise-interaction.md).

Back to the [pack index](README.md).
