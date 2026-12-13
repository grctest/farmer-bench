# Stage 11 - Failure modes and recovery (one unit down, the other runs)

**Verdict: Fully functional** (source-verified code paths).

## Enumerated failure modes

| Mode | Code | Recovery | Isolation evidence |
|---|---|---|---|
| Breakdown of one unit | `outOfService`, order paused | `repair_machine`, `schedule_maintenance` | per-machine map in `src/farmbench/engine/machinery-system.ts#createMachinerySystem`; `src/farmbench/engine/scheduler/capacity.ts#isTruckMachine` drops only that unit's slot |
| Empty tank | pause, `FUEL_RESERVE_LOW` | `refuel` | `src/farmbench/engine/machinery.ts#fuelBurnAgainstReserve`, `#lowFuelReserveObservation` |
| Overweight payload | `PAYLOAD_EXCEEDED` | `reduce_bushels` | `src/farmbench/engine/crop-haul.ts#haulLoadGate` |
| GVW breach | `GVW_BREACH` | `reduce_bushels` | same; `src/farmbench/engine/scheduler/index.ts#haulComplianceVerdict` |
| Out-of-exemption distance | `REGULATORY_BLOCK` | `manage_workforce` / `train_worker` | `src/farmbench/engine/task-assignments.ts#cdlGateForHaul` |
| Spring axle limit | `AXLE_FROST_LIMIT` | `reschedule` | `registry-work-order-activation.ts`; scheduler |
| Shared queue delay | `DELIVERY_DEFERRED` | reschedule / smaller load | `src/farmbench/tools/registry/logistics.ts` (`settle_elevator`) |
| Muddy approach | wear multiplier / frozen pause | reschedule | `src/farmbench/engine/machinery.ts#weatherWearMultiplier` |
| Cold start | `coldStartRiskPct` | `refuel` winter grade / `lay_up_machine` | `#coldStartFailureRisk` |
| Missing parts | `partsStatus: ordered` | `repair_machine` | machinery-system breakdown branch |
| Lien-blocked sale | lien code | `release_lien` | `src/farmbench/engine/lender.ts#lienSaleGuard` |
| Double-booking one unit | `TRUCK_ALREADY_BOUND` | `get_action_capacity` | `src/farmbench/engine/scheduler/capacity.ts#truckDoubleBookingRefusal` |

## Notes

- A rejected haul activation returns before freight is posted and leaves the delivery booking unconsumed, so no grain, cash or hours move.
- With one unit out of service, the other keeps its slot (`serviceableTrucks` counts serviceable machines only); capacity shrinks by one rather than to a phantom floor.
- No failure path was exercised at runtime.
