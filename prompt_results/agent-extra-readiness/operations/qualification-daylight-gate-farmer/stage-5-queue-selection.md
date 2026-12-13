# Stage 5 - Queue selection

`src/farmbench/engine/scheduler/work-orders.ts#selectNextQueuedOrder` (`work-orders.ts:1689-1720`).

## Behaviour (source-verified)

- Filters `status === 'queued'`; returns null when empty.
- Starvation override: if the longest-waiting queued order has waited `STARVATION_WAIT_TICKS = 40` (`queueWaitTicks` from `createdTick`, `:1644-1659`), it dispatches first.
- Otherwise the deterministic priority head (`sortWorkOrders(queued)[0]`) wins, and among orders with the same priority and enterprise the longest-waiting one is chosen (`:1701-1719`).

## Live caller

`src/farmbench/engine/scheduler/index.ts:1228` inside the queued-dispatch loop; the selected order is removed from `pendingQueued` before eligibility checks (`:1229-1232`).

## Does it skip an eligible order?

No. It picks one order per iteration; if that order is ineligible (untrafficable, no truck, no machine/operator) the loop continues with the next candidate, so an eligible lower-priority order is still reached. The starvation branch is the documented fairness rule, not a skip.

## What works

Selection is deterministic, starvation-bounded and does not drop eligible work.

## What is missing

- `queueWaitTicks` uses `createdTick`, not the tick the order entered the queue, so a long-lived preempted order jumps the starvation queue immediately after preemption. This matches "longest-waiting" only if age means creation age; worth documenting (no defect found).
