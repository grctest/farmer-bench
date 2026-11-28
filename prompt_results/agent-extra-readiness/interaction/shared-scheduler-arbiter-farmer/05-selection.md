# Stage 5 — Selection

Does `selectNextQueuedOrder` pick by the same comparator and account for enterprise identity and aging?

## Intent (docs)

`lat.md/scheduler.md#...`: `selectNextQueuedOrder` chooses orders; the scheduling contract promises progress for all enterprises.

## Source-verified

- `src/farmbench/engine/scheduler/work-orders.ts#selectNextQueuedOrder:1401-1416` takes `head = sortWorkOrders(queued)[0]`, then restricts the fairness rotation to orders with `order.priority === head.priority` **and** the same `enterpriseId ?? fieldId` (`:1409-1414`), returning `longestWaitingQueued(topPriority, tick) ?? head`. **[source-verified]**
- `longestWaitingQueued:1374-1392` is never consulted for other priority classes. **[source-verified]**

## Verdict

**Partially fair.** Aging works only for the head's priority/enterprise class; an undated low-priority order from another enterprise never reaches the rotation (F1).
