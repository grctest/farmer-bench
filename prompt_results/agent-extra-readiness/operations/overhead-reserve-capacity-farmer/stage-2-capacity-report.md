# Stage 2 - Capacity report

Does `get_action_capacity` report the same slots the scheduler can bind?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | Crew and machine slots. |
| Reachable | Yes | Same tool. |
| Executed | Yes | Handler 199-220. |
| Effective | Partial | Crew hours/slots agree with dispatch; truck remaining slots are not reported. |
| Observable | Yes | `schedulableCrew`, `schedulableMachines`, `boundMachines`. |
| Settled/durable | N/A | Read-only. |
| Repeatable | Yes | Deterministic. |

## Trace

- **Handler:** `capacityResourcesForState` (199-203) -> `phaseCapacity` (212) -> `resolveOverheadReserveHours` (213) -> `crewSlotsAfterReserves` (215-220).
- **Scheduler counterpart:** `engine/scheduler/index.ts` 758-773 derives `reserveHours`, `crewAfterReserve`, `crewHoursBudget`, `bookingCrewSlots`, then `availableSlots = min(machines - boundMachines, bookingCrewSlots - boundOperators)`.
- **Tool report:** `schedulableMachines = max(0, machines - boundMachines)` (292-295); `trucks: resources.trucks` (290) with no `schedulableTrucks` or bound-truck count.
- **Engine mutation:** none.
- **Source symbol:** `src/farmbench/tools/registry/scheduler.ts#get_action_capacity`, `src/farmbench/engine/scheduler/index.ts#runScheduler`.
- **Evidence class:** source-verified.

## Result

Partial. The crew-hour/slot report matches the scheduler's reserve math, refuting the suspected "ignores the reserve" seam. Truck-slot reporting is weaker: the tool reports the fleet size but not how many trucks are already bound, so an agent cannot see the truck binding limit before committing a haul (finding F11-3). The scheduler does bound truck work at `truckSlots = effectiveResources.trucks` (`index.ts`, 1116).
