# Stage 1 - Orientation

Does the agent see operator skill, authority, fatigue and daylight windows before binding orders?

## Evidence matrix

| Dimension | Result |
|---|---|
| Tool/schema | `get_action_capacity`, `get_scheduler_status`, worker/owner status tools. |
| Registration/availability | Capacity tool publishes `daylightHours` through `PhaseCapacity` (`src/farmbench/engine/scheduler/capacity.ts:424-469`); status publishes owner status and paused orders (`src/farmbench/tools/registry/scheduler.ts:323-332`). |
| Handler | `capacityResourcesForState` derives crew/fleet; `phaseCapacity` derives daylight; `ownerStatusPayload` reports fatigue/workload. |
| Engine mutation | Read-only. |
| Scheduler/Night caller | Same derived capacity used by dispatch and by `get_action_capacity` (`lat.md/scheduler.md#Scheduling loop`). |
| Persisted state/invariants | Reads labour workers, machinery fleet and wellbeing seams. |
| Observation/alert | Capacity readout, work-window observation, owner status. |
| Ledger/NAV | None. |
| Source symbol | `src/farmbench/engine/scheduler/capacity.ts#phaseCapacity`; `#capacityResourcesForState`. |
| Evidence class | source-verified. |

## Trace

Before binding, the agent can read how many crew and machine slots exist, how many daylight hours the phase has, and owner fatigue. Worker injury/illness/time-off appear through the worker readouts that `workerAvailable` consults. Work windows (smoke, lightning, trafficability) are exposed through the weather/work-window observation.

This stage is functional.
