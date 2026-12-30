# 9. Interaction with the enterprise it serves

## Scope

Verify the tractor is real capacity for the work-order and grain-handling chains, that `hire_contractor` is a genuine fallback when it is out of service, and that a tractor-dependent job fails safe rather than completing for free when the machine is grounded.

## Evidence matrix

| Gate | Tool / action | Engine symbol | Predicate / branch | Persisted state | Observation / alert | Ledger / NAV | Evidence |
|---|---|---|---|---|---|---|---|
| Machine capacity | `get_action_capacity` | `capacityResourcesForState` (`scheduler/capacity.ts:350`) | serviceable (condition > 0, not outOfService, not laid up, delivered) machines raise `machines`; grounded machines are subtracted; the tractor adds one machine slot | `state.machinery.machines` | capacity readout | — | `source-verified` |
| Transport / haul capacity | `start_work_order { operation: 'haul' \| 'transport_machine' }` | `WORK_ORDER_OPERATIONS`, `machineCapabilityVerdict`, `isTruckOperation` | `transport_machine` is a legal operation; the bound tractor must carry the capability (or its implement); truck-slot accounting is limited to `grain_truck*` units — a 300-hp tractor adds a machine slot, not a truck slot | work-order binding | — | — | `source-verified` |
| Grain handling capacity | `unload_grain`, `store_grain` | `storageCapacityAvailable` (`storage-logistics.ts:925`) | capacity is storage-structure truth; the tractor supplies `transport_machine` capacity into the haul/truck chain, not bin space | `inventory` lots | status | — | `source-verified` |
| Grounded job fails safe | dispatch | `machineCapabilityVerdict` (`MACHINE_OUT_OF_SERVICE`, `MACHINE_NOT_DELIVERED`, `DUE_SERVICE`, `COLD_START_REFUSED`, `FUEL_EMPTY`) | grounded/undelivered/overdue/empty machines are refused before work progresses; a grounded tractor cannot complete for free | order remains queued/paused | actionable `enablingTool` | — | `source-verified` |
| Contractor fallback | `hire_contractor` | `hireContractorToolEntry` (`tools/registry/machinery/hire-contractor.ts`) | available only when `externalLaborAllowed(state)`; books crew-days from a seeded physical pool; `CONTRACTOR_UNAVAILABLE` names `nextAvailableWeek` | `contractorBookings` | quote/readout | cost + standing at Night | `source-verified` |
| No phantom operator | dispatch | `operatorQualifiedForOperation` | transport/haul require `machine_operator` specialty + CDL gate; the owner is CDL-gated for haul/transport | — | — | — | `source-verified` |

## Notes

- The tractor is "machine capacity", not a truck: `isTruckMachine` keys on `equipmentId.startsWith('grain_truck')`. A `transport_machine` order occupies a truck slot when dispatched via a truck id; the tractor itself contributes a machine slot and its `transport_machine` capability is what allows it to be bound to transport/haul work directly.
- `hire_contractor` remains a genuine capacity substitute when the tractor is out of service.

## Stage verdict

**Fully functional (source-verified)**.
