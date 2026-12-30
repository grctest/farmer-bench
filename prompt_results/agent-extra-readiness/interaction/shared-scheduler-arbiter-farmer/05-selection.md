# 05 — Selection

## Scope

Trace `selectNextQueuedOrder`; does it pick by the same comparator, and does it account for the enterprise that submitted the order?

## Contract

`lat.md/scheduler.md#Scheduling loop`: "`selectNextQueuedOrder` chooses orders" and dispatch order comes from deterministic `sortWorkOrders` priority.

## Source trace

`src/farmbench/engine/scheduler/work-orders.ts#selectNextQueuedOrder` (line 1767):

1. Filters the input to `status === 'queued'`; returns `null` if none.
2. Computes the longest-waiting queued order (`longestWaitingQueued`, using `queueWaitTicks = currentTick - createdTick`). If its wait is at least `STARVATION_WAIT_TICKS` (40, line 1758), it returns that order — regardless of priority.
3. Otherwise it takes `sortWorkOrders(queued)[0]` (the same comparator as the active loop), then among queued orders with the same priority and same `enterpriseId ?? fieldId` as that head, returns the longest-waiting one.

Live caller chain: `runScheduler` queued dispatch loop (`src/farmbench/engine/scheduler/index.ts:1256`) calls `selectNextQueuedOrder(pendingQueued, completedClock.ticks)` once per candidate; the caller removes the chosen order from `pendingQueued` and, if it cannot bind, `continue`s to the next candidate (so an undispatchable head does not block the queue).

## Evidence (`probe-verified`, seed 1)

```
select at tick 39: WO-HI2 | at tick 40: WO-LOW threshold: 40
```

`WO-LOW` (priority 0, created tick 0) is not chosen at 39 ticks; at 40 ticks the escape returns it over the priority-9 `WO-HI2`.

## What works

- Selection uses the same `sortWorkOrders` comparator as the rest of the scheduler.
- It is enterprise-aware within a priority class: the head's enterprise is used to pick the longest-waiting order in that bucket.
- The starvation escape exists and is observable (`fairness.waitTicks`, `fairness.longestWaiting`).
- If the selected order cannot bind (blocked field, no machine/operator), the loop continues and tries the next queued order rather than stalling.

## What is broken or missing

- **The selection escape is not preserved through the rest of the dispatch pass.** The selected low-priority order is activated in the same loop, and a later higher-priority candidate in that pass preempts it (see [07-starvation-check.md](07-starvation-check.md)).
- Selection does not consider whether an order's `field` is trafficable, its machine is capable, or its operator is available; those gates are evaluated after selection. That is a deliberate "try next" design, but it means `selectNextQueuedOrder` is not a predictor of what will actually dispatch (a head can be skipped and the second candidate chosen).
- `earliestDeadline` / `dueDay` does not participate in the escape: a priority-0 order with a due date today and a 39-tick wait still loses to a priority-9 order with no deadline.

## Fix

- Preserve starvation promotion past the end of the dispatch pass: either return early from the queued loop after activating a starvation-promoted order, or make preemption honour queue age (F1).
- Optionally, make `selectNextQueuedOrder` return a ranked list rather than a single order so the caller can apply capability gates without re-running the comparator.

Evidence class: `source-verified` + `probe-verified (seed 1)`.
