# Stage 4: Preemption

Trace `preemptForHigherPriority`: does a higher-priority order actually displace
an in-progress or queued lower-priority one through a live path?

**Verdict: Partially functional.**

| Field | Evidence |
| --- | --- |
| Tool/schema | No direct tool; triggered by dispatch pressure |
| Registration/availability | Called from `preemptQueuedOrder` (`scheduler/index.ts:1481-1517`) inside the dispatch loop (`:1216-1229`) |
| Handler | `preemptForHigherPriority` (`engine/scheduler/work-orders.ts:1564-1604`) |
| Engine mutation | Active lower-priority order is re-queued (`queueWorkOrder`) and marked `stale: true`; its bindings are released |
| Scheduler/Night caller | Live dispatch loop |
| Persisted state/invariants | Order status returns to `queued`; no paused state, so no explicit resume is needed |
| Observation/alert | Reason note on the order; reassignment notices |
| Ledger/NAV | None in the preemption itself |
| Source symbol | `src/farmbench/engine/scheduler/work-orders.ts#preemptForHigherPriority`, `src/farmbench/engine/scheduler/index.ts#preemptQueuedOrder` |
| Evidence class | source-verified |

## What works

- Preemption is reachable from a live tick when a queued higher-priority order
  cannot get a machine.
- The displaced order is re-queued, not paused, so it can be selected again when
  resources free up; the docs' "defers instead of destroys" claim holds.
- `preemptForHigherPriority` itself supports displacement by `machineId` *or*
  `operatorId` (`work-orders.ts:1576-1585`).

## What is broken or missing

- `preemptQueuedOrder` only builds candidates with `order.machineId !== null`
  and only passes `machineId` (`index.ts:1490-1508`). An active order that holds
  only an operator can never be preempted, even though the engine helper
  supports it. This is F02-1.
- Preemption is not exercised for operator-only active orders (F02-1).
  Truck-bound haul orders are already covered: a truck is a machine bound as
  `machineId` (`boundTruckSlots`, `scheduler/index.ts:518-555`;
  `isTruckMachine`, `capacity.ts:219-231`).

## Fix

See F02-1.
