# Stage 1: Orientation

From the docs, the records to track across the boundary: paused-order TTL (`AUTO_CANCEL_PAUSED_DAYS`), overdue bump cap (`OVERDUE_BUMP_CAP`), machine hold (`MACHINE_HOLD_DAYS`), and calendar-keyed lifecycle records settled at Night.

## Evidence matrix

| Property | Result | Evidence |
|---|---|---|
| Exposed | Yes | `lat.md/scheduler.md#Carry-over and resume`, `lat.md/finance-night.md#Lifecycle and structure wear`, `lat.md/core-primitives.md#Calendar` |
| Reachable | Yes | public scheduler tools report paused/overdue state |
| Executed | source-verified (no probe) | |
| Effective | Yes | constants are consumed by the Night pass |
| Observable | Yes | observation reports paused age, overdue days, window open |
| Settled/durable | Yes | fields persisted on the work order |
| Repeatable | Yes | |

## Trace

- Constants: `MACHINE_HOLD_DAYS = 5`, `AUTO_CANCEL_PAUSED_DAYS = 21`, `OVERDUE_BUMP_CAP = 7`, `OVERDUE_AUTO_CANCEL_DAYS = 21` (`carry-over.ts:93-123`).
- Persisted aging fields: `pausedDay`, `pausedYearIndex`, `dueYearIndex`, `overdueBumps`, `machineId`, `stale` (`work-orders.ts` `WorkOrderState`).
- Observation: `observe.ts:2733-2750` reports overdue days, paused age and window open with the year index.

## What works

The documented bounded values exist as named constants and the observation surfaces the derived ages. This stage is fully functional.

## What is broken or missing

Nothing at orientation; the defects appear in how the values are applied (F-08-1, F-08-2, F-08-5).
