# Stage 5 — Queue selection

**Question:** does `selectNextQueuedOrder` pick the next eligible order instead of skipping it?

**Contract (`lat.md`):**
- `lat.md/scheduler.md#Work orders` — `sortWorkOrders` "fixes deterministic priority order".
- `lat.md/scheduler.md#Scheduling loop` — "Dispatch order comes from deterministic `sortWorkOrders`
  priority"; delegated orders keep their hand preference through dispatch.

## What works (source-verified)

`engine/scheduler/work-orders.ts#selectNextQueuedOrder` (:1731-1753):

1. Filters to `status === 'queued'`; returns `null` when empty.
2. Returns `longestWaitingQueued` once any queued order has waited `STARVATION_WAIT_TICKS = 40`
   (:1722, :1737-1743), so a continuously fed higher-priority class cannot starve an enterprise.
3. Otherwise takes the head of `sortWorkOrders(queued)` and, among ties on priority and
   enterprise/field, the longest-waiting one (:1744-1752).

**Live-caller chain:** `scheduler/index.ts#runScheduler` calls it at :1241 inside the
`if (fieldHours > 0)` queue loop (:1209-1402). The selected order is removed from
`pendingQueued` (:1243-1245); if the order is ineligible (missing/blocked/untrafficable field at
:1247-1252, or no free truck slot at :1257-1262), the loop `continue`s to the next pick. An order
that cannot bind a machine/qualified operator routes through preemption
(`preemptQueuedOrder`, :1309-1335) and, failing that, stays queued with a `CAPACITY_SHORTFALL`
notice (:1378-1402). Because an ineligible order is removed only from the local `pendingQueued`
list and retains `status: 'queued'` in `workingOrders`, it is retried on a later tick — it is not
permanently skipped. Consequently a lower-priority *eligible* order is still tried in the same
pass and is not skipped behind an ineligible head. The observation publishes the `fairness`
tuple (`waitTicks`, `starvationWaitTicks`, `longestWaiting`) at observe-views.ts:4834-4840.

## What is broken or missing (F6 — Low)

- Field-blocked and truck-slot skips at scheduler/index.ts:1252 and :1261 are silent `continue`s:
  no notice is emitted, so the agent watching `get_notices` cannot see that its order was passed
  over or why. (Capacity shortfall *does* emit `CAPACITY_SHORTFALL` at :1393-1400 — the gap is
  specific to field/truck-slot skips.)
- `selectNextQueuedOrder` does not pre-filter by operator qualification. An unqualified head is
  selected, skipped, and re-selected on subsequent phases; it stays visibly queued with
  `operatorQualified: false`, so the agent can reassign, but there is no explicit skip signal.

## Fix

In `runScheduler` (:1247-1262), emit a bounded once-per-order-per-day `WORK_ORDER_DISPATCH_SKIPPED`
notice with a machine-readable reason (`field_missing`, `field_not_trafficable`,
`infrastructure_blocked`, `truck_slots_full`) and an `enablingTool`. Optionally add a
`qualificationAware` mode to `selectNextQueuedOrder` that prefers a qualified order when the head
is known-unqualified, while preserving the starvation bound.

**Evidence:** source-verified; no runtime probe (per operator constraint). Committed test files
`tests/unit/engine/queue-discipline.test.ts` and `tests/unit/engine/p2-capacity-night-controls.test.ts`
are historical/committed artifacts only — not executed in this audit.
