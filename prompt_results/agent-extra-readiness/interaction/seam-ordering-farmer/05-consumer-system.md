# Stage 5 — Consumer system

**Status: BROKEN — reads stale state.** *Evidence: source-verified.*

`src/farmbench/engine/scheduler/index.ts#runScheduler` (599) gates field work on
`field.trafficable` at four sites: 827, 1072 (activation/resume), 1432 and 1490
(`resumeWeatherPausedOrders`). Every read is the raw field flag; there is no
`trafficabilityForField` helper in `agronomy.ts` or anywhere else. Because scheduler is
slot 3 and agronomy slot 4 (`tick.ts:30-31`), these reads see `V[T-1]` while agronomy
writes `V[T]` later in the same tick. Live chain:
`facade.ts#endPhase:317` → `runTick:99-101` →
`createSchedulerSystem` (`index.ts:2065`) → `runScheduler:827`. *source-verified.*

Effect: a field that becomes trafficable in tick T cannot be dispatched until tick T+1;
work orders pause on yesterday's mud. This is the narrow lens failure.
