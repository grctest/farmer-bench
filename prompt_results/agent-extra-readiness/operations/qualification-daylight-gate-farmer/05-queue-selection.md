# Queue selection

**Audit lens:** qualification daylight gate farmer  
**Stage verdict:** Works  
**Evidence:** source-verified

## What the design promises

`lat.md/scheduler.md#Scheduling loop:45` says dispatch order comes from deterministic `sortWorkOrders` priority and urgent work can preempt.

## What I checked against current source

- `selectNextQueuedOrder` (`work-orders.ts:1401-1416`) filters `status === queued`, sorts and breaks ties by `longestWaitingQueued` within the top priority/field class (source-verified).
- `preemptForHigherPriority` and `preemptQueuedOrder` are wired at `scheduler/index.ts:1132-1177` (source-verified).
- No path drops an eligible top-priority order; failure to bind leaves it queued with a notice (source-verified).

## Verdict

Works.

## Related findings

F4
