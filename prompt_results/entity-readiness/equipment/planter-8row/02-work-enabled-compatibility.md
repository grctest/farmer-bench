# Stage 2 — Work enabled and compatibility (`planter_8row`)

**Stage verdict: Fully functional.**

## Complete trace

| Layer | What the source does | Exact symbol | Evidence class |
|---|---|---|---|
| Exposed | `configure_machine` registers attachment/option fitting; `plant_field` (order 11) creates a plant order; `activate_work_order` binds resources; `get_machinery_status` publishes attachments/options. Exactly one `plant_field` entry; `TOOL_BY_NAME` rejects duplicates. | `src/farmbench/tools/registry/machinery-configure.ts`, `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`, `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries`, `src/farmbench/tools/registry.ts#TOOL_BY_NAME` | source-verified |
| Reachable | Machinery tools are phase `M/A/E` or `*`; `plant_field` is phase `*`; binding requires a free capable machine/operator or the order queues with `activate_work_order`. | `src/farmbench/tools/registry.ts#availableToolsForState`; `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` | source-verified |
| Executed | `checkMachineConfigure` refuses an underpowered tractor with `IMPLEMENT_INCOMPATIBLE` and a reason naming required vs offered hp; refuses an implement whose capabilities omit the operation; charges `ATTACH_SWITCH_HOURS = 0.5` on attach change and `SWITCH_TRAVEL_KMH = 8`. `resolveFleetBinding` requires an owned fleet record and refuses out-of-service/grounded/laid-up/undelivered/overdue-service units. | `src/farmbench/engine/machinery.ts#checkMachineConfigure` (lines 913–980), `#ATTACH_SWITCH_HOURS`, `#SWITCH_TRAVEL_KMH`; `src/farmbench/tools/registry/machinery-configure.ts#resolveFleetBinding` (call site) | source-verified |
| Effective | `machineCapabilityVerdict` — the one verdict shared by activation and dispatch — enforces out-of-service/grounded/laid-up/lease-expired/undelivered/due-service, attachment capability, attachment hp floor (75), and crop scope for scoped planters. A bare tractor cannot execute `plant` (generic `NO_CAPABLE_EQUIPMENT` check). | `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` (lines 764–828, 1031–1059); `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder` | source-verified |
| Observable | Refusals name `enablingTool: 'configure_machine'`, `'buy_machine'`, `'repair_machine'`; `get_action_capacity` reports governing constraint (implement/tractor/crop-scope/fuel-buffer/crew/machine). | `src/farmbench/engine/scheduler/capacity.ts#capacityTruthView`; `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries` | source-verified |
| Settled | Switch time charged to the bound active order; no cash posted by configure. Factory options priced at buy/lease time through `factoryOptionsAdjustments` and stamped on `configure`. | `src/farmbench/tools/registry/machinery.ts#buy_machine`, `#lease_machine`; `src/farmbench/engine/machinery.ts#factoryOptionsAdjustments` | source-verified |
| Durable | Pairing and options persisted on `MachineState.configure`; invariants sweep bound machine/operator ids. | `src/farmbench/engine/state/invariants.ts#assertStateInvariants`; `src/farmbench/engine/state/land-state.ts#MachineState` | source-verified |

## Evidence matrix

| Claim | Source | Class | Result |
|---|---|---|---|
| `checkMachineConfigure` enforces 75 hp floor and rejects underpowered tractor with specific code | `machinery.ts#checkMachineConfigure` | source-verified | Pass (`IMPLEMENT_INCOMPATIBLE` + reason) |
| Attachment/switch time 0.5 h charged | `machinery.ts#ATTACH_SWITCH_HOURS`, configure handler | source-verified | Pass |
| No second shadow `plant` registration | `TOOL_BY_NAME` duplicate throw; one `plant_field` entry | source-verified | Pass |
| Implement cannot work unattached / without seed | `machineCapabilityVerdict`; seed gate in scheduler | source-verified | Pass |
| Factory options real and `plant`-gated | `MACHINE_FACTORY_OPTIONS` (`requiresCapability: 'plant'`), `#factoryOptionCapabilityMismatch` | source-verified | Pass |

## Stage findings

- No Critical/High/Medium/Low defect specific to compatibility. The only related open item — bound planter condition not scaling plant acres — is tracked as **PL8-IMPL-WEIGHT-RATE (Medium)** in stage 6, because the defect is in work-rate settlement, not in binding.
- `no_till_coulter` is not a gate for planting no-till ground (only `till`/`plow` are forbidden on no-till fields); the prior PL8-OPTION-ONLY claim is not reproduced (see *Resolved since prior audit*).

Runtime behavior not re-probed.
