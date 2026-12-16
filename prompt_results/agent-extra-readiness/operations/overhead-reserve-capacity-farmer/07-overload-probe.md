# Stage 7 — Overload probe

Question: with more orders than slots, does the scheduler queue rather than over-bind?

## What works

- **source-verified** the activation gate queues an order when the machine count is saturated or when bound operators reach the schedulable crew:
  `queueWorkOrder(order, 'phase_capacity')` returns `OK` with `queuedReason: 'phase_capacity'`
  and `enablingTool: 'end_phase'` (`registry-work-order-activation.ts:1040-1065`).
- **source-verified** `OPERATOR_BUSY` and `MACHINE_BUSY` prevent double-binding the same operator or machine (`:1029-1040`).
- **source-verified** the dispatch loop tracks `remainingCrewHours` and truck slots, so a saturated phase stops dispatching (`scheduler/index.ts:1197,1261-1266`).
- **source-verified** preemption can displace a lower-priority active order to make room (`work-orders.ts:1640`).

## Gaps

- The queue outcome is a "success" envelope (`OK`) with a `queuedReason`, so an agent that only checks `ok` believes the order is running; only the status field reveals it.
- The queue is not bounded by a phase count; the stale-pause TTL later cancels an unserved queued order, which the agent sees only as a notice.

## Fix

- Return `QUEUED` as a distinct code (or set `ok: false` with `recoverable: true`) and include the estimated dispatch phase in the payload.
