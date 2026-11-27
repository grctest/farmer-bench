# Stage 5 — Selection

`selectNextQueuedOrder` must pick by the same comparator and account for the submitting enterprise so low-priority domains are not starved.

## Intent (docs)

`lat.md/scheduler.md#Scheduling loop` names `selectNextQueuedOrder` as the chooser used by dispatch.

## Source-verified

- `src/farmbench/engine/scheduler/work-orders.ts#selectNextQueuedOrder:1401-1416` filters `status === 'queued'` (`:1405`), takes `sortWorkOrders(queued)[0]` as head (`:1407`), then restricts the aging rotation to orders with the **same priority and same `enterpriseId ?? fieldId`** as the head (`:1409-1414`) and returns `longestWaitingQueued(topPriority, currentTick) ?? head` (`:1415`).
- `longestWaitingQueued:1374-1392` uses `queueWaitTicks = currentTick - createdTick` (`:1363-1371`) with id tie-break, so within that narrowed set the longest-waiting order rotates first.
- Live caller: `scheduler/index.ts#runScheduler:1063-1068`, inside the `while (pendingQueued.length > 0)` dispatch loop. The selected order is then checked for field trafficability, truck slots, machine capability and operator skill (`:1069-1125`) before settlement.

## Verdict

**Partially functional.** Enterprise fairness is applied only among orders at the head's priority and enterprise. There is no cross-priority aging: if any higher-priority order remains queued, the head is always from that class, so lower-priority enterprises never reach selection (F1).
