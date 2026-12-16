# Stage 2 - Shared capacity

Goal: `capacityResourcesForState` exposes one finite pool of hands, fleet hours and power, so a second enterprise's work order really competes with the first.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `get_action_capacity` publishes the slots | committed-artifact |
| Reachable | pass | read-only | committed-artifact |
| Executed | pass | `capacityResourcesForState` (343) computes crew from `1 + employed` (onboarding-weighted), machines/trucks from the delivered serviceable fleet, `sleepDebt` from owner workload | source-verified |
| Effective | pass | `phaseCapacity` derives one budget per phase; `overheadReserveHoursForState` holds a reserve; dispatch, the reserve hold and `get_action_capacity` agree | committed-artifact |
| Observable / recoverable | pass | `capacityTruthView` explains one order's governing constraint | committed-artifact |
| Settled / durable | pass | no enterprise gets a private pool; capacity is recomputed from the same state each tick | committed-artifact |

## Trace

- Owner symbols: `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` (343), `#phaseCapacity`, `#schedulableCrewSlots` (759), `#overheadReserveHoursForState`, `#governingConstraintForWorkOrder`; `src/farmbench/engine/labor-system.ts#dailyLaborCycle`.

## Findings

- **TESC-02 (Low)** the `base` parameter's crew is ignored: `capacityResourcesForState` overwrites crew from headcount, so `DEFAULT_CAPACITY_RESOURCES.crew` never acts as a floor.
