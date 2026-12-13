# Stage 5 - Selection: does `selectNextQueuedOrder` use the same comparator and account for the owner?

## Design intent

The selector should pick the next queued order consistently with the documented
priority order, and it should not let one enterprise starve the others.

## What the code does

`selectNextQueuedOrder` (`src/farmbench/engine/scheduler/work-orders.ts:1689-1716`):

1. filters `queued`,
2. computes `oldest = longestWaitingQueued(queued, currentTick)`; if its wait is
   `>= STARVATION_WAIT_TICKS` (40, `:1683-1688`) it returns `oldest` immediately,
3. otherwise takes `head = sortWorkOrders(queued)[0]` - the same comparator as
   stage 3,
4. then narrows to orders of the head's priority **and** head's
   `enterpriseId ?? fieldId`, and returns the longest-waiting one of that subset.

`longestWaitingQueued` (`:1660-1687`) uses `queueWaitTicks = max(0, currentTick -
createdTick)` and breaks ties by id.

Live caller: `src/farmbench/engine/scheduler/index.ts:1228` inside the dispatch
queue loop.

## What works

- Selection uses the same comparator as dispatch sorting, so the two cannot
  disagree on priority.
- Aging is a real, state-derived bypass: after 40 queued ticks the oldest order
  anywhere dispatches before a fresh high-priority one, so a continuously fed
  priority class cannot starve the queue.
- The owner is considered - but only as `enterpriseId ?? fieldId`, i.e. the
  field (F1).

## What is broken or missing

- **Enterprise identity is a field id** (F1). Two enterprises working the same
  field share one fairness bucket, and one enterprise spread over several fields
  is treated as several independent competitors - the opposite of multi-enterprise
  arbitration.
- **The aging threshold is fixed and not agent-visible**: `STARVATION_WAIT_TICKS`
  is a private constant (`:1681`), not reported in the observation, and not
  documented in `lat.md/scheduler.md` (F3).
- The wait clock is `createdTick`, which is not reset when an order is preempted
  or paused/resumed, so a long-paused order can jump the queue immediately on
  resume; that is arguably correct for fairness but is undocumented and can
  surprise an agent that expects resume order to follow priority.

## How to fix

- Populate a real `enterpriseId` at creation (F1).
- Publish `starvationWaitTicks` and each queued order's wait in the observation.
- Document the aging rule and the `createdTick` semantics in
  `lat.md/scheduler.md#Scheduling loop`.

## Runtime status

Not re-probed.
