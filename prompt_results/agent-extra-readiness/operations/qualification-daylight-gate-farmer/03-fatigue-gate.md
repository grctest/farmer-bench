# Fatigue gate

**Audit lens:** qualification daylight gate farmer  
**Stage verdict:** Works  
**Evidence:** source-verified

## What the design promises

`lat.md/environmental-systems.md#Worker safety` and `lat.md/machinery-labor.md#Labor:33` promise fatigue revokes availability; `lat.md/community-welfare.md#Owner work capacity:81` adds whole-day fatigue cycles.

## What I checked against current source

- Owner fatigue ≥ 90 blocks (`scheduler/index.ts:288`); hired `workerAvailable` (`labor.ts:270-277`) checks fatigue < 90 and 1.5× shift; `workerWithinDailyShiftCap` (`:318-322`) bounds the whole day (source-verified).
- Re-checks occur at dispatch (`:1106-1176`) as well as activation, so an over-fatigued operator cannot bind later in the season (source-verified).
- Observation publishes `operatorFatigue` but not the cap that was exceeded (source-verified).

## Verdict

Works.

## Related findings

F1, F5
