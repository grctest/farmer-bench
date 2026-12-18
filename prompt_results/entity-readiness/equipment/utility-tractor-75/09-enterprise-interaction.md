# Stage 9: Interaction with the enterprise it serves

**Stage verdict: Partially functional.** The tractor is real machine capacity for implement work and the contractor path is a genuine substitute, but its `transport_machine` capability contributes nothing to the storage/handling chain. Evidence classes: **source-verified**; no **runtime-probed** claim.

## Fixed configuration reasoned about

Seed `ut75-audit-2026`; ruleset `realism_v1`; canonical opening (40 leased acres, one field, grain-handling structures and one grain truck); horizon 365 days / 1,460 ticks. No runtime probe.

## Evidence matrix

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | Field-work, storage, logistics and contractor tools registered once. |
| Reachable | PASS | Tractor is in the opening fleet; contractor needs external labour allowed (default true). |
| Executed | PASS | Scheduler counts delivered serviceable machines; contractor bookings create real orders for harvest/spray/till. |
| Effective | PARTIAL | Tractor capacity is real for planting/spraying/tillage; it cannot haul grain and transport orders have no effect. |
| Observable and recoverable | PASS | Capacity readout, contractor market, work-order status, enabling tools on refusal. |
| Settled and durable | PASS | Work orders settle crop effects; contractor costs settle through the finance seams. |
| Repeatable and economical | NOT VERIFIED | No fixed-seed run. |

## Complete trace

| Field | Detail |
|---|---|
| Tool/action and exact schema | Capacity: `get_action_capacity` (`schedulerToolEntries`). Work binding: `activate_work_order`, field-work verbs. Storage: `unload_grain`, `manage_storage`. Fallback: `hire_contractor` (`hireContractorToolEntry`), `get_contractor_market`, `cancel_contractor_booking`. |
| Registration and availability predicate | All single registrations; `hire_contractor` carries `available: externalLaborAllowed` and `availableToolsForState` also blocks it when external labour is disabled. Other machinery entries have no predicate. |
| Handler | `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`; `src/farmbench/engine/scheduler/index.ts#runScheduler`; `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable`; `src/farmbench/tools/registry/machinery/hire-contractor.ts#hireContractorToolEntry`. |
| Engine mutation | Machine slots derived from serviceable delivered fleet; storage capacity writes lots; contractor bookings persist scheduled `contractor_booking` items and, for immediate services, work orders with `machineId: 'CONTRACTOR'`. |
| Scheduler/Night caller | Scheduler TickSystem each phase; `settleDueContractorBookings` in the Night labour pass; market/storage Night passes. |
| Persisted state and invariants | `workOrders`, `scheduled[]` contractor bookings, `inventory` lots with `storageStructureId`, `machinery.machines`. |
| Observation | `get_action_capacity` slots and reserve; `get_contractor_market` quotes; `get_storage_status`; work-order and alert views. |
| Ledger/NAV settlement | Contractor cost to `contractor_expense`/`cash`; storage fees to `storage`/`cash`; grain lots to `inventory`; machine NAV in the machinery bucket. |
| Exact source symbols | `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`, `#isTruckOperation`, `#TRUCK_OPERATIONS`; `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable`, `#storedQuantityInStructure`; `src/farmbench/tools/registry/machinery/hire-contractor.ts#hireContractorToolEntry`; `src/farmbench/engine/coop-system.ts#settleDueContractorBookings`; `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict`. |
| Evidence class | Source-verified. |

## Entity-specific checks

- **Real capacity.** `capacityResourcesForState` counts the utility tractor as one machine slot when delivered and serviceable, and the scheduler binds it to orders that pass the capability verdict. A planted crop, spray record or bale is a persisted outcome, not a notice.
- **Storage/handling.** `unload_grain` requires a combine grain tank and bushel bin; the utility tractor has neither a grain tank nor a haul capability. Grain movement is bound to the `grain_truck_25t` fleet (`isTruckOperation` + truck slots). The tractor's `transport_machine` capability provides no storage or handling capacity (UT-H4).
- **Contractor fallback.** `hire_contractor` is available by default (`allowExternalLabor !== false`), books capacity from the regional pool, and creates real contractor work for harvest/spray/till or a locked future window for plant/drill; it does not depend on the farm's tractor being serviceable. Recorded-only services (baling, hauling, trucking) move no grain.
- **Fails safe when grounded.** A grounded/laid-up/out-of-service tractor is refused by `machineCapabilityVerdict` (`MACHINE_OUT_OF_SERVICE`, `MACHINE_LAID_UP`, `DUE_SERVICE`), dispatch pauses the order, and no crop effect settles for free. The contractor path remains the alternative.
- **Truck-slot quirk.** A `transport_machine` order occupies a truck slot in dispatch even when the bound machine is the utility tractor, although `boundTruckSlots` excludes non-truck machines for the non-active count.

## Findings

- UT-H4 - see [findings-and-fixes.md](findings-and-fixes.md).
