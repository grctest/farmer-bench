# Stage 7 - Starvation check

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; runtime-probed: none.

## What works

- With strict priority, a late-submitted low-priority order is not starved
  forever: `selectNextQueuedOrder` promotes it at 40 ticks of wait
  (work-orders.ts:1731-1737).
- Enterprise round-robin in `sortWorkOrders` spreads dispatch inside a bucket
  before the escape is needed (work-orders.ts:1569-1595).
- Overdue orders gain a nightly priority bump up to `OVERDUE_BUMP_CAP` = 7
  (`src/farmbench/engine/scheduler/carry-over.ts`), adding another anti-starvation
  lever.

## What is broken or missing

- The guarantee is bounded, not immediate: up to ten days of wait, and the
  escape only applies to `queued` orders, not `proposed` ones (which need
  activation) or paused ones (which need resume conditions).
- If higher-priority orders also age past 40 ticks, the oldest wins regardless
  of priority, so the escape can be consumed by high-priority work that has
  been queued just as long; a low-priority order then waits another round.
- There is no published fairness metric (per-enterprise wait percentiles), so
  the "without starvation" claim has no artifact proving it over a season.

## Fix

- Track per-order `queuedSinceTick` (already derivable from `createdTick`) and
  publish max/median wait per enterprise in the run report; consider aging by
  priority-adjusted wait so the escape cannot be monopolized.
