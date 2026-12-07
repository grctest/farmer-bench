# Stage 2 - Shared capacity

`capacityResourcesForState` exposes one finite pool of hands, fleet hours and power, so a second enterprise's work order really competes with the first.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | pass | `capacityResourcesForState` (`src/farmbench/engine/scheduler/capacity.ts:326`); `phaseCapacity` (`:432`). |
| Reachable | pass | Called by `capacityTruthView` (`capacity.ts:708`) and the scheduler/dispatch path. |
| Executed | pass | Crew = `1 + employed`, machines = serviceable fleet minus grounded, trucks = serviceable trucks (`capacity.ts:368-388`). |
| Effective | pass | There is no per-enterprise capacity object: every enterprise draws from the same derived numbers, so one enterprise's bound order reduces the slots another can use. |
| Observable | pass | `CapacityTruthView` exposes `crewHours`, `choreReserveHours`, `slots` (`capacity.ts:701-722`). |
| Settled | pass | Fatigue, slip risk and sleep debt are derived from persisted wellbeing (`capacity.ts:382-387`). |
| Repeatable | pass | Deterministic from state; no caller-supplied capacity. |

## Full trace

- Public tool / action: `get_action_capacity`.
- Handler: `capacityTruthView` -> `capacityResourcesForState` -> `phaseCapacity` (`capacity.ts:707-722`).
- Engine mutation: none (read-only).
- Scheduler / Night caller: dispatch reads the same capacity.
- Persisted state / invariants: labour workers, machinery fleet, wellbeing.
- Observation / alert: capacity readout.
- Ledger / NAV: none directly.
- Source symbol: `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`.
- Evidence class: source-verified.

## Notes

- Capacity is a single pool by construction; the "three independent pools" failure mode is not present. The base `DEFAULT_CAPACITY_RESOURCES` is only a fallback for callers with no state (`capacity.ts:78-82,370-381`).
