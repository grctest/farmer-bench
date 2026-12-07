# Stage 4 - Daylight gate

Are only operators inside daylight hours considered for binding?

## Evidence matrix

| Dimension | Result |
|---|---|
| Tool/schema | Capacity-derived, not a per-operator tool. |
| Registration/availability | `phaseCapacity` returns `fieldHours` as the phase window's daylight overlap, and `daylightHours` (`src/farmbench/engine/scheduler/capacity.ts:460-469`). |
| Handler | Active progress uses `hours = fieldHours - switchDebit` and skips at zero (`src/farmbench/engine/scheduler/index.ts:1011-1024`); queued dispatch is inside `if (fieldHours > 0)` (`1115`); weather-pause resume returns early when `fieldHours === 0` (`1537`). |
| Engine mutation | No mutation when there is no daylight/night-light capacity. |
| Scheduler/Night caller | `createSchedulerSystem` -> `runScheduler(fieldHours, ...)`. |
| Persisted state/invariants | None. |
| Observation/alert | `daylightHours` is published; night work needs `nightLights` (`src/farmbench/engine/scheduler/capacity.ts:463`). |
| Ledger/NAV | None. |
| Source symbol | `src/farmbench/engine/scheduler/capacity.ts#overlapWithDaylight`; `#phaseCapacity`. |
| Evidence class | source-verified. |

## Trace

Daylight is enforced at the capacity layer: at Night without night lights, fieldHours is zero, so no queued work binds and no active order progresses. During dawn/dusk the phase window is clipped to the daylight overlap, so the crew gets only the daylight hours. This is a legitimate design - daylight is a property of the phase, not of an individual operator - and it is live.

The exception is the Night carry-over resume plan (finding F14-1). `applyResumeDecisionPlan` runs in the Night block with `availableOperatorIds(next, 1)` and no `workWindow`, so it can mark a paused daylight-only order active and bind an operator even when there are no field hours. The weather-pause resume path explicitly guards this with `fieldHours === 0`; the Night plan does not.

This stage is partially functional.
