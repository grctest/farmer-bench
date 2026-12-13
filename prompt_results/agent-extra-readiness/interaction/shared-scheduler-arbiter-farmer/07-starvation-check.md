# Stage 7 - Starvation check: do low-priority enterprise orders eventually run?

## Design intent

"Prioritized without starvation": a late-submitted or low-priority enterprise's
orders must eventually dispatch rather than wait forever behind a continuously
fed higher-priority queue.

## What the code does

Three independent bounds exist:

1. **Aging bypass** - `selectNextQueuedOrder` dispatches the globally
   longest-waiting queued order once it has waited `STARVATION_WAIT_TICKS` = 40
   ticks (`src/farmbench/engine/scheduler/work-orders.ts:1689-1716`). 40 ticks =
   10 simulated days.
2. **Enterprise round-robin inside a priority band** - `sortWorkOrders`
   (`:1512-1556`) interleaves enterprise queues, so equal-priority orders from a
   late enterprise appear within the first N positions of the band.
3. **Overdue handling** - an overdue order gets +1 priority per night up to
   `OVERDUE_BUMP_CAP` = 7 (`carry-over.ts:123`, `scheduler/index.ts:2348-2355`)
   and auto-cancels past `OVERDUE_AUTO_CANCEL_DAYS` = 21 (`carry-over.ts:114`,
   `:571`), so a stalled order cannot pin the queue head forever.

Also: `selectNextQueuedOrder` is called in a loop that removes the selected order
from the local pending list each iteration (`index.ts:1228-1235`), so a blocked
oldest order cannot prevent others from being considered in the same tick.

## What works

Starvation is bounded by construction, and the bypass is on the live path. This
is the strongest part of the lens.

## What is broken or missing

- Bounded waiting is not guaranteed progress: the aging bypass only changes
  *selection*. If the order needs a resource no fleet unit can supply, it stays
  queued and its `createdTick` advantage repeats every tick; the actual work
  still needs a machine/operator. That is correct physics, but the lens should
  not read the bypass as a guarantee of completion.
- The 40-tick constant assumes orders are queued for days only because of
  contention; a season with a long weather pause can exceed it while waiting for
  conditions, and the bypass then promotes a weather-blocked order ahead of
  ready work every tick (it is skipped after failing gates, but it consumes the
  selection slot). Not measured here.
- No test or probe demonstrates a deliberately starved enterprise eventually
  dispatching; the unit tests cover the helper (`tests/unit/engine/queue-discipline.test.ts:157-160`)
  but not a multi-enterprise season.

## How to fix

- Add a scripted two-enterprise scenario: enterprise A submits orders every day
  with priority 5, enterprise B submits one order at priority 0; assert B
  dispatches within 40 queued ticks. (Runtime; requires a probe.)
- Consider resetting/using a "ready-ticks" counter that only advances when the
  order was actually selectable and blocked by contention, so weather waits do
  not consume the aging advantage.

## Runtime status

Not re-probed.
