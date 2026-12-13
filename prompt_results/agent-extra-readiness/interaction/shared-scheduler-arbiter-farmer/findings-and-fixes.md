# Findings and fixes - shared-scheduler arbiter farmer

Severity-ranked, source-verified. No dispatcher probe was run, so no finding rests
on runtime output.

Counts: **1 high, 3 medium, 2 low**.

---

## F1 - HIGH - "Enterprise" identity on work orders is never populated; the fairness unit is the field

**Evidence**

- `src/farmbench/engine/scheduler/work-orders.ts:608` (`createWorkOrder`):
  `enterpriseId: input.enterpriseId ?? input.fieldId`.
- `CreateWorkOrderInput.enterpriseId` exists (`work-orders.ts:528`) but no caller
  passes it: `src/farmbench/tools/registry-work-orders.ts:1098`,
  `src/farmbench/tools/registry/scheduler.ts:829`, `:967`,
  `src/farmbench/engine/animal-enterprises.ts:781`,
  `src/farmbench/engine/automation.ts:642`,
  `src/farmbench/engine/agronomy-field-weather.ts:237`.
- No work-order tool accepts an `enterpriseId`/`enterprise_id` argument: grep
  under `src/farmbench/tools` matches only `retire_enterprise`
  (`registry/diversification.ts:657`) and the schema alias table
  (`input-schema-fallbacks.ts:286`, `:922`).
- The fairness code consumes exactly that identity:
  `sortWorkOrders` (`work-orders.ts:1531`), `selectNextQueuedOrder`
  (`:1706-1708`).

**Impact**

The prompt's arbitration unit - the enterprise - is never represented. Orders
from two enterprises on one field share a bucket; one enterprise across several
fields is split into several "competitors". The round-robin still prevents
field-level starvation, but it cannot arbitrate enterprises.

**Fix**

- Add an optional `enterpriseId` argument to the work-order creation tools, or
  derive it from the field/enterprise assignment at booking, and pass it into
  `createWorkOrder`.
- Validate it against the enterprise registry (or a known set) and include it in
  `WorkOrderObservation` (already typed, `observe.ts:1665`).
- Add a unit test that two orders from different enterprises on one field land in
  different round-robin buckets.

---

## F2 - MEDIUM - Priority is zero for every order at creation; only manual reorder and overdue bumps differentiate it

**Evidence**

- `src/farmbench/engine/scheduler/work-orders.ts:630`: `priority: input.priority ?? 0`;
  no creator passes `priority` (same six call sites as F1).
- Only writers: `reorder_work_order` (`src/farmbench/tools/registry/scheduler.ts:539-580`,
  `reorderWorkOrder` in `src/farmbench/engine/scheduler/carry-over.ts:496-505`)
  and the nightly overdue bump (`src/farmbench/engine/scheduler/index.ts:2348-2355`,
  cap `OVERDUE_BUMP_CAP` = 7 at `carry-over.ts:123`).

**Impact**

Priority arbitration exists but is dormant unless the agent manually reorders.
The comparator, preemption and aging all key off a value that is almost always
equal, so "prioritized without starvation" in practice means "FIFO with
round-robin and a 40-tick bypass".

**Fix**

Accept a bounded integer `priority` on work-order creation (validated in the
dispatcher schema and `createWorkOrder`), defaulting to 0, and document its range
and meaning. Keep overdue bumps additive and capped.

---

## F3 - MEDIUM - Documentation does not match the implemented comparator or the fairness policy

**Evidence**

- `lat.md/scheduler.md#Scheduling loop` says only "Dispatch order comes from
  deterministic `sortWorkOrders` priority" and that `selectNextQueuedOrder`
  chooses orders.
- `src/farmbench/engine/scheduler/carry-over.ts:494` ("resume order follows
  priority, age, then id") and the `reorder_work_order` description
  (`registry/scheduler.ts:539`) omit the due-day key and the enterprise
  round-robin implemented in `compareWorkOrderUrgency`
  (`work-orders.ts:1494-1510`) and `sortWorkOrders` (`:1526-1553`).
- `STARVATION_WAIT_TICKS` = 40 (`work-orders.ts:1681-1688`) appears nowhere in
  `lat.md/`.

**Impact**

An agent reading the docs cannot predict the observed dispatch order, cannot
know that equal-priority work is interleaved by owner, and cannot know that a
40-tick bypass exists.

**Fix**

Add a short "Fairness" paragraph to `lat.md/scheduler.md#Scheduling loop`
stating: priority desc, due asc, age asc, id; enterprise round-robin within a
band; 40-tick aging bypass; overdue +1/night to a cap of 7. Update the
carry-over sentence and the tool description to match.

---

## F4 - MEDIUM - Whole-farm plan is advisory: it never becomes queued orders, priorities or enterprise identities

**Evidence**

- `record_farm_plan` (`src/farmbench/tools/registry/farm-plan.ts:17-68`) calls
  `recordFarmPlan` and returns `{ plan, budget }`; `src/farmbench/engine/farm-plan.ts`
  writes only plan records (no `workOrders` write in the file).
- `lat.md/runner-scripts.md:79`: the plan "never reveals hidden yields or prices
  and never changes scoring."

**Impact**

The prompt's stage 2 ("does a whole-farm plan convert enterprise intentions into
real queued orders with a priority and an enterprise identity?") is answered no.
The plan's `acreageByEnterprise` is stored but never joined to the queue. This is
consistent with the documented advisory scope, but the documentation never says
that explicitly, and an agent could reasonably expect the plan to feed the
scheduler.

**Fix**

Minimum: state in `lat.md/runner-scripts.md#Whole-farm planning and budgeting`
that plans are advisory and generate no work orders. Optional design change: an
opt-in materialization of proposed orders per enterprise.

---

## F5 - LOW - Preemption is only explained through a free-text `pausedReason`

**Evidence**

`src/farmbench/engine/scheduler/work-orders.ts:1638-1643`: the preempted order is
re-queued with `pausedReason: "preempted by higher-priority order <id> (day ...)"`
and `stale: true`. There is no structured `preemptedBy` field on
`WorkOrderState`, and `WorkOrderObservation` (`observe.ts:1653-1682`) exposes only
`pausedReason`/`stale`.

**Fix**

Add `preemptedBy?: string` (order id) and `preemptedTick?: number` to
`WorkOrderState` and the observation, and keep the human-readable reason.

---

## F6 - LOW - The aging bypass uses `createdTick` and is not agent-visible; weather-blocked orders consume the bypass

**Evidence**

- `queueWaitTicks` = `currentTick - order.createdTick`
  (`work-orders.ts:1649-1658`), used by `longestWaitingQueued` (`:1660-1687`)
  and `selectNextQueuedOrder` (`:1689-1716`).
- `STARVATION_WAIT_TICKS` is a private, non-exported constant (`:1681`), and no
  observation reports queue wait (carry-over reports overdue days, not wait).

**Impact**

An order waiting on weather for 40 ticks gains the same bypass advantage as one
blocked by contention, and neither the agent nor an auditor can see the wait.
Because the bypass order is removed from the local pending list after failing
its gates, other orders are still considered in the same tick, so this is a
fairness-priority distortion, not a deadlock.

**Fix**

Track "ready-but-queued" ticks separately from total wait, or reset the aging
counter when an order's gates are unsatisfied. Export the constant and add
`queueWaitTicks` to the work-order observation.

---

## What works (no finding)

- `sortWorkOrders` is the live comparator (`scheduler/index.ts:764`, `:1648`,
  `:1683`, `:1786`; `carry-over.ts:511` via `sortPausedOrdersForResume`).
- `selectNextQueuedOrder` is live (`scheduler/index.ts:1228`) and shares the
  comparator.
- `preemptForHigherPriority` is live through `preemptQueuedOrder`
  (`scheduler/index.ts:1296`, `:1567-1601`).
- `runScheduler` is the body of the registered `scheduler` tick system
  (`scheduler/index.ts:2216-2260`, `:2452`; `systems.ts:171-185`).
- Starvation is bounded by the 40-tick bypass, the round-robin, the overdue bump
  cap and the 21-day auto-cancel (`carry-over.ts:114`, `:123`, `:571`).
