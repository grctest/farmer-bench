# Stage 3 — Preemption

Question: does `preemptForHigherPriority` pause the lower-priority holder, mark it stale and release the machine?

## What works

- **source-verified** `work-orders.ts#preemptForHigherPriority` (:1640) only considers
  `status === 'active'` orders holding the incoming order's machine or operator, with strictly
  lower priority and a different id.
- **source-verified** each displaced order is passed through `queueWorkOrder(...)` with a reason
  naming the incoming order and day; for active orders that releases `machineId` and
  `operatorId` (`withReleasedBindings`), and the result is stamped `stale: true`.
- **source-verified** the return value `{ orders, preemptedIds }` is consumed by
  `scheduler/index.ts:1682`, which retries dispatch when something was preempted.
- **source-verified** `queueWorkOrder` calls `assertTransition(order, 'queued')`, and
  `active → queued` is a legal edge (`ALLOWED`), so the transition table is respected.

## Gaps

- Preemption does not emit a notice or effect naming the preempted order, so the agent only sees the order's status/stale flag after the fact.

## Fix

- Push an `emit` effect (`WORK_ORDER_PREEMPTED`) with both ids in `scheduler/index.ts` where `preemptedIds` is returned.
