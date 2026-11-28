# Daylight gate

**Audit lens:** qualification daylight gate farmer  
**Stage verdict:** Works structurally; not quantified  
**Evidence:** source-verified

## What the design promises

`lat.md/scheduler.md#Capacity:37` says `fieldHours` is the phase window overlap with daylight and night needs `nightLights`.

## What I checked against current source

- `phaseCapacity`/`overlapWithDaylight` produce `fieldHours`; dispatch admits work only when `fieldHours > 0` (`scheduler/index.ts:1031`) (source-verified).
- Night is a non-interactive phase in `clock.ts#PHASE_WINDOWS` unless `nightLights` (source-verified).
- Agent sees only `daylightLegal = fieldHours > 0` (`observe-views.ts:1351-1353`), not remaining hours (source-verified).

## Verdict

Works structurally; not quantified.

## Related findings

F2
