# 2. Work enabled and compatibility

## Scope

Binding a bale work order to the baler, a ≥75 hp tractor, an operator and eligible cut forage/straw; `checkMachineConfigure` horsepower floor; both `bale_straw` and `bale_forage` attachments; the 0.5 h attach/switch charge; no shadow registration; no work unattached or without a windrow/residue.

## Evidence matrix

| Requirement | Exact source symbol(s) | Evidence class | Result |
|---|---|---|---|
| 75 hp floor enforced on bind | `src/farmbench/engine/machinery.ts#checkMachineConfigure` (894, power block ~960); callers: `src/farmbench/tools/registry-work-order-activation.ts` (1577), `src/farmbench/tools/registry/machinery-configure.ts` (390) | source-verified | Pass — refuses when `powerHp < requiredPowerHp` with a reason naming both values; code is generic `IMPLEMENT_INCOMPATIBLE` (F-BAL-10) |
| Implement must carry the operation | `checkMachineConfigure` (`implementCapabilities.includes(operation)`) | source-verified | Pass — baler carries `bale_straw` and `bale_forage`; a tractor alone cannot claim either |
| Tractor-mounted implement cannot power itself | `src/farmbench/engine/scheduler/machine-capability.ts` (~645): mount `tractor` + `required_power_hp` without an attachment → `IMPLEMENT_INCOMPATIBLE` | source-verified | Pass |
| 0.5 h attach/switch charged | `checkMachineConfigure` → `switchHours` (`ATTACH_SWITCH_HOURS = 0.5`), `switchKm` via `travelSpeedKphFor` + `SWITCH_TRAVEL_KMH`; persisted on activation (`switchHoursPending`, `MAX_SWITCH_HOURS_PENDING = 8`) and consumed in the scheduler | source-verified | Pass |
| `machineryToolEntries` exposes both bale attachments | `get_machinery_status` catalog projection (`capabilities: [...item.capabilities]`, `powerRequirementHp`, `workingWidthM`) | source-verified | Pass |
| No shadow registration for either op | `TOOL_REGISTRY` duplicate-name assertion (`src/farmbench/tools/registry.ts` ~948); single bale path is `manage_forage` (`registry-work-order-forage.ts#forageToolEntries`) for `bale_forage` and `start_work_order` for `bale_straw` | source-verified | Pass |
| `bale_forage` requires a `forage_field` plan | `src/farmbench/tools/registry-work-orders.ts` (1189): `ENABLING_TOOL_REQUIRED` → `manage_forage` | source-verified | Pass |
| `bale_straw` requires surface residue | `registry-work-orders.ts` (1216) `NO_RESIDUE` below `MIN_BALE_RESIDUE_KG_HA` | source-verified | Pass |
| No work without a windrow | `manage_forage schedule` for rake/bale requires an active (non-baled) windrow (`PREREQUISITE`) | source-verified | Pass |
| Operator qualified | `src/farmbench/engine/scheduler/index.ts` (262/265: `bale_straw`/`bale_forage` → `machine_operator`) | source-verified | Pass |
| Attachment must be owned/delivered/grounded-checked | `registry-work-order-activation.ts` `resolveFleetBinding`; `machineGrounded`/`machineDelivered` | source-verified | Pass (`UNKNOWN_MACHINE`, `MACHINE_OUT_OF_SERVICE`, `MACHINE_LAID_UP`, `MACHINE_NOT_DELIVERED`) |

## End-to-end trace

| Layer | Detail |
|---|---|
| Public tool/action & schema | `manage_forage` (field_work, order 24.85; `action: schedule`, `operation: bale_forage`, `fieldId`, `storageId`, `acres`); `start_work_order` (scheduler, order 10; `operation: bale_straw`, `machineId`, `attachmentId`, `operatorId`); `activate_work_order` (order 12); `configure_machine` (machinery, order 47.5). |
| Registration / availability | `forageToolEntries` registers `manage_forage`; `schedulerToolEntries` registers `start_work_order`/`activate_work_order`; `configureMachineToolEntry` registers `configure_machine`. All M/A/E. |
| Handler | `manage_forage schedule` validates the operation, resolves the windrow (must exist and not be baled), locks `acres` to `windrow.cutAcres`, rejects `zoneId`, and calls `createOperationWorkOrder` with `effectData.kind = 'forage_field'`. Activation binds tractor (`machineId`) + baler (`attachmentId`/configured) + operator. |
| Engine mutation | `createOperationWorkOrder` derives capacity from the baler row (1.5 m × 6 kph fallback → `areaRateAcH`), sets `configuredAttachmentId`, `switchHoursPending`, `totalDistanceKm`. Activation stamps order state and the machine's `attachmentId`. |
| Scheduler / Night caller | `createSchedulerSystem` calls `runScheduler`; `machineCapabilityVerdict` re-checks the bound machine's capability and horsepower at dispatch; `switchHoursPending` is debited from progress each tick. |
| Persisted state & invariants | Order: `operation`, `acres`, `effectData` (`forage_field` with `cropId`/`storageId`), `machineId`, `operatorId`, `configuredAttachmentId`, `switchHoursPending`. Machine: `attachmentId`, `configure`. `assertStateInvariants` rejects a work order referencing an unknown machine. |
| Observation / alert | `get_action_capacity`; `get_machinery_status` publishes `attachmentId`/`configure`; rejection `data.enablingTool` names `manage_forage`/`configure_machine`. |
| Ledger / NAV settlement | No cash at bind; switch hours become fuel/wear during progress via `postWorkOrderCosts`. |
| Exact source symbol(s) | `src/farmbench/engine/machinery.ts#checkMachineConfigure`, `#ATTACH_SWITCH_HOURS`; `src/farmbench/tools/registry-work-order-activation.ts`; `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder`; `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict`; `src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries`. |

## Detail

- **Horsepower** — a 75 hp `utility_tractor_75` clears the floor; any lower-power tractor is refused with a reason stating "implement needs 75 hp but the power unit offers N hp". The refusal code is shared (`IMPLEMENT_INCOMPATIBLE`), not dedicated (F-BAL-10).
- **Switch** — attaching a baler to a tractor charges 0.5 h and `0.5 × travelSpeed` km, consumed from the order's progress.
- **Unattached** — a bare tractor cannot claim `bale_*` (capability check) and the baler cannot self-power (mount/required-power check); this is a genuine two-machine chain.

## Stage status

**Fully functional (source-verified)** except the generic underpowered-tractor code (F-BAL-10, Low). No runtime probe.
