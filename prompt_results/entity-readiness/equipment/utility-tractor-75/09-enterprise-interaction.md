# 9. Interaction with the enterprise it serves

## Scope

How the tractor enters capacity and work-order binding, `storageCapacityAvailable`, contractor fallback and fail-safe behaviour for tractor-dependent work when the tractor is grounded or out of service.

## Evidence matrix

| Requirement | Exact source symbol(s) | Evidence class | Result |
|---|---|---|---|
| Tractor counted as real machine capacity | `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` (line 350) counts serviceable machines, excludes out-of-service/laid-up/undelivered and subtracts `groundedMachineCountForState` | source-verified | Pass |
| `storageCapacityAvailable` sees the tractor | `engine/storage-logistics.ts#storageCapacityAvailable` (925) is a **structure-capacity** helper (bins/sheds); the tractor's `grain_tank_bu` is null and it has no `haul`/`unload_grain` capability, so it is not storage capacity | source-verified | N/A for this entity (clarified; storage capacity is structural) |
| Work-order binding requires a capable tractor | `engine/scheduler/machine-capability.ts#machineCapabilityVerdict` checks the bound unit's own catalog capability and `required_power_hp`; a bare tractor without a matching implement is refused | source-verified | Pass |
| Grounded / out-of-service fails safe | `machineGrounded` (condition < 40) → `MACHINE_OUT_OF_SERVICE`; `capacityResourcesForState` removes the slot; `createMachinerySystem` pauses an active order mid-flight when it crosses the threshold; `machineCapabilityVerdict` refuses binding; scheduler dispatch revalidates | source-verified | Pass |
| Laid-up fails safe | `machineLaidUpForYear` → `MACHINE_LAID_UP`; capacity excludes it; `layUpYearIndex` hides phantom slots in later years | source-verified | Pass |
| `hire_contractor` fallback exists | `tools/registry/machinery/hire-contractor.ts#hireContractorToolEntry` (line 234, order 72, M/A/E) with services `combine_harvest`/`spraying`/`hauling`/`tiling`/`baling`/`trucking`/`till`/`plant`/`drill`; available when `externalLaborAllowed` | source-verified | Pass |
| Tractor-dependent jobs cannot complete for free | Scheduler `machineCapabilityVerdict` + `applyCropWorkOrderCompletion`/machinery physics only operate on completed orders bound to a real machine; no completion path without a bound machine | source-verified | Pass |

## End-to-end trace

| Layer | Detail |
|---|---|
| Public tool/action & schema | `get_action_capacity` (read), `start_work_order`/`activate_work_order` (binding), `hire_contractor` (order 72, service+field required). |
| Registration / availability | `hire_contractor` is `available: externalLaborAllowed`; `availableToolsForState` also hides it when external labor is disabled. Work-order tools are phase-admitted. |
| Handler | `activate_work_order` computes the shared `machineCapabilityVerdict`; `hire_contractor` checks the regional crew pool and books capacity/charges the quote. |
| Engine mutation | Work orders bind `machineId`/`operatorId`/`configuredAttachmentId`; contractor bookings persist as `contractor_booking`/`recorded_only` scheduled items; completed field work uses `applyCropWorkOrderCompletion`. |
| Scheduler / Night caller | `runScheduler` applies one `machineCapabilityVerdict` gate to active dispatch and weather-paused resume; `capacityResourcesForState` feeds phase machine slots; contractor settlement runs in the Night pass (`settleDueContractorBookings`). |
| Persisted state & invariants | `workOrders`, `machinery.machines`, `scheduled`, `contractorCapacityPct`; invariants check unique ids, bound machine/operator and non-negative money. |
| Observation / alert | `get_action_capacity` publishes slots/governing constraint; `get_machinery_status` exposes `grounded`/`laidUp`/`outOfService`; paused orders carry the enabling tool (`repair_machine`, `activate_work_order`); `MACHINE_GROUNDED`/`MACHINE_LAID_UP` notices. |
| Ledger / NAV settlement | Contractor hire debits `contractor_expense`/`cash`; machine work order fuel/wear flows through the machinery system and ledger; no ledger mint on failed bindings. |
| Exact source symbol(s) | `engine/scheduler/capacity.ts#capacityResourcesForState`; `engine/scheduler/machine-capability.ts#machineCapabilityVerdict`; `engine/scheduler/index.ts#runScheduler`, `#operatorQualifiedForOperation`; `engine/machinery.ts#machineGrounded`, `#machineLaidUpForYear`; `tools/registry/machinery/hire-contractor.ts#hireContractorToolEntry`; `engine/storage-logistics.ts#storageCapacityAvailable`. |

## Notes

- The prompt's phrase "storageCapacityAvailable and work-order binding see the tractor as real capacity" conflates two different authorities: `storageCapacityAvailable` is a structure (bin/shed) capacity gate and never reads the machine fleet; the tractor's capacity is counted in `capacityResourcesForState` and consumed through work-order binding. Both are live; the tractor is not an inventory-storage structure and has no grain tank (`grain_tank_bu: null`).
- The tractor has only `transport_machine`; grain movement (`haul`/`unload_grain`) belongs to the `grain_truck_25t` / combine rows, not to this tractor. `hire_contractor` does provide `hauling`/`trucking`/`plant`/`spraying` capacity as a fallback independent of the tractor's service state.
- A grounded or laid-up tractor cannot be bound and cannot finish a crop pass for free: the scheduler refuses the order before dispatch and pauses an active order that crosses the grounding threshold.

## Stage status

**Fully functional** (source-verified): capacity counts the tractor, grounding/laid-up fail safe, and the contractor fallback is a real priced tool. No runtime probe.
