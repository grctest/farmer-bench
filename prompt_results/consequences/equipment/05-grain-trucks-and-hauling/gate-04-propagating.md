# Gate 4 - Propagating

Run identity: seed 1, standard (`realism_v1`), full observability, baseline,
standard difficulty, pragmatist, 365 days. Opening scenario `standard`. No runtime probe.

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | one truck down during harvest; one destination full; `buy_machine grain_truck_second`; `schedule_delivery` |
| Registration/availability predicate | `buy_machine` phase `M/A/E`; leads 7 days for the second truck |
| Handler | `.../machinery.ts#buy_machine`; `.../logistics.ts#schedule_delivery` |
| Engine mutation | `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` counts serviceable `grain_truck*` units; `#truckDoubleBookingRefusal` blocks a second live bind; `src/farmbench/engine/market-system.ts` bin-mixing/co-storage/pest Night; `src/farmbench/engine/storage-logistics.ts#storagePestBuyerGate` |
| Scheduler/Night caller | `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` (`boundTruckSlots`, truck slot gate at dispatch and resume); machinery/market Night passes |
| Persisted state | out-of-service truck, bound truck slots, paused orders, bin pest population/stamps, co-storage risk indexes, delivery bookings |
| Observation/alert | `CAPACITY_SHORTFALL` (enabling `hire_contractor`), `GRAIN_TANK_FULL` (enabling `unload_grain`), `MACHINE_SPILL` (unreachable), silo-heating and pest notices, `get_elevator_matrix` per-buyer remaining capacity |
| Recovery action | repair the truck, buy the second truck, hire a contractor (hauling is recorded-only), rebook another destination, unload the combine |
| Buyer/disposal gate | per-buyer receiving caps; pest-contaminated lot refused at sale and haul with `baitStoragePests` named |
| Ledger/NAV settlement | repair once-keyed; second-truck purchase 4,500,000c (delivery 7 days); no phantom truck slot |
| Exact source symbol | `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`, `#truckDoubleBookingRefusal`, `#TRUCK_DOUBLE_BOOKING_CODE`; `src/farmbench/engine/market-sale-paths.ts#haulReservedQuantity` |
| Evidence class | source-verified |

## Spread paths that are real

- Truck failure -> `capacityResourcesForState.trucks` falls -> queued truck
  orders cannot dispatch (`boundTruckSlots >= truckSlots`) -> combine keeps
  harvesting until `GRAIN_TANK_FULL` -> harvest binding refused -> field work
  stalls. The truck order also pauses on breakdown.
- Destination capacity -> `schedule_delivery` returns `SLOT_FULL` with
  `nextAvailableDay`; the ranked matrix exposes per-buyer remaining capacity.
- Bin mixing -> lots sharing a receiving structure with a moisture spread above
  2 points take the grade ladder at settlement (`binGradeAfterMixing`), and
  co-stored wet mates transfer a capped contagion share.
- Pests -> infested structure contaminates co-stored lots at Night; both haul and
  sale refuse through `storagePestBuyerGate`.
- Wet holding follows the grain onto the received elevator lot, so elevator
  holding counts down the same clock.
- Field access: `infrastructureBlocksField` pauses the order and names the
  enabling tool.

## Spread paths that are not real

- Trailer contamination cannot spread: no bed record can be created, so
  `trailerCarryoverBlocked` is always false (see F-05-04).
- Machine spill cannot spread to soil/water/worker: `recordMachineSpill` has no
  caller, and `machineSpillObservation` has no caller (see F-05-05).
- The spill-attribution fields (`spreadFieldId`, `spreadImplementId`,
  `workerExposed`) are only written inside the unreachable Night settlement.

## Duplicate-slot exploit attempts

- Binding the same truck to two live orders: refused with
  `TRUCK_ALREADY_BOUND` (`machineCapabilityVerdict` calls
  `truckDoubleBookingRefusal`).
- Buying a second `grain_truck_25t`: refused as duplicate equipment; the distinct
  `grain_truck_second` is the supported second slot.
- Yard-only implements do not add a field-machine slot when a catalog is supplied.
- A non-truck machine on a truck job does not occupy the truck slot
  (`boundTruckSlots` checks `isTruckMachine`).

## Verdict

**Pass** for the reachable propagation paths (truck slot, destination capacity,
bin quality, pests, wet holding, field access). Spread from spills and trailer
carryover is not implemented despite being documented.
