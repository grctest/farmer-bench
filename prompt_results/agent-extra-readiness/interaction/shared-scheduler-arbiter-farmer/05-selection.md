# Stage 5 - Selection

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; runtime-probed: none.

## What works

- `src/farmbench/engine/scheduler/work-orders.ts#selectNextQueuedOrder`
  (work-orders.ts:1725-1747) enforces a starvation escape: once the
  longest-waiting queued order has waited `STARVATION_WAIT_TICKS` (40 ticks,
  work-orders.ts:1716) it dispatches first regardless of priority.
- Below the threshold it takes `sortWorkOrders(queued)[0]`, then rotates among
  same-priority, same-enterprise orders by longest wait (work-orders.ts:1738-1746).
- `queueWaitTicks`/`longestWaitingQueued` are the single wait authority
  (work-orders.ts:1685-1714).

## What is broken or missing

- 40 ticks is ten simulated days: a low-priority enterprise can be starved for
  ten days before the escape, which is a long time for a season-long run.
- The escape uses the oldest order *anywhere*, so it can jump a critical order
  that waited 39 ticks; there is no severity or due-date consideration.
- `oldest` is chosen by strict `>` (with an id tie-break), so equal-age orders
  are deterministic but arbitrary by id.

## Fix

- Make the threshold configurable per operation class, or age orders by
  priority deficit (wait × priority gap) rather than a flat 40 ticks; include
  `dueDay` in the escape ordering so an overdue order wins ties.
