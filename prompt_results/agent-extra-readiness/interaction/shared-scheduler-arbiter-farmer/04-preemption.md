# Stage 4 - Preemption: is `preemptForHigherPriority` reachable from a live tick?

## Design intent

`lat.md/scheduler.md#Scheduling loop`: "`preemptForHigherPriority` lets urgent
work take resources."

## What the code does (live-caller chain)

1. `runScheduler`'s queue loop (`src/farmbench/engine/scheduler/index.ts:1225-1235`)
   selects an order with `selectNextQueuedOrder`; if it cannot bind
   (`remainingSlots === 0 || machineId === undefined || operatorId === undefined`)
   it calls `preemptQueuedOrder(...)` (`:1296-1317`).
2. `preemptQueuedOrder` (`index.ts:1567-1601`) filters active orders holding a
   machine/operator, with strictly lower priority, that the incoming order can
   actually use (`canUse`), sorts by priority then id, and calls
   `preemptForHigherPriority`.
3. `preemptForHigherPriority` (`work-orders.ts:1606-1647`) re-queues those
   holdings (`queueWorkOrder`) and marks them `stale: true` with a reason naming
   the incoming order and day.
4. The loop then recomputes used machine/operator sets, remaining slots and
   candidate bindings (`index.ts:1318-1340`).

The helper is also exported on the public engine surface
(`src/farmbench/public/engine-operations.ts:179` barrel), but the live chain
above is the one that matters.

## What works

- Preemption is reachable from a real tick, not advisory: it runs inside the
  dispatch loop when a queued order is blocked by a resource.
- It never preempts equal-or-higher priority (`order.priority >= incoming.priority`
  returns the order unchanged, `work-orders.ts:1631`), and `canUse` prevents
  preempting an order for a resource the incoming order cannot use.
- The preempted order is queued (bindings released) rather than failed, so it
  keeps its coverage and returns to the fairness queue with its original
  `createdTick`.

## What is broken or missing

- With all priorities at 0 (F2), preemption never fires in practice unless the
  agent has manually reordered an order; the mechanism is live but dormant.
- A preempted order is stamped `stale: true` and its machine hold is released;
  if it was mid-field its remaining work is delayed by the re-queue. That is the
  intended cost, but no observation line explains why it was preempted beyond
  `pausedReason`, and the incoming order's identity is only in that string.

## How to fix

Allow creation-time priorities (F2) so preemption is exercisable, and add a
structured `preemptedBy` field to the work-order state/observation instead of
encoding it in `pausedReason`.

## Runtime status

Not re-probed.
