# System wiring

**Audit lens:** qualification daylight gate farmer  
**Stage verdict:** Works  
**Evidence:** source-verified

## What the design promises

`lat.md/scheduler.md#Scheduling loop:43-45` names `createSchedulerSystem` as the live TickSystem entry point wrapping `runScheduler`.

## What I checked against current source

- `createSchedulerSystem` (`scheduler/index.ts:1844-1900`) derives resources/capacity once per tick, runs `runNightAutomations` on Night, cancels stale paused orders, then dispatches gated work (source-verified).
- The qualification gate is called at dispatch (`:1106,1119,1160,1170,1428,1510,1520,1820`) and at activation/delegation (source-verified).
- Night-pass ordering is fixed by `CANONICAL_SYSTEM_ORDER` (`tick.ts:26`) (source-verified).

## Verdict

Works.

## Related findings

F3
