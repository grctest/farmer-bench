# Findings and fixes - shared scheduler arbitration

**Verdict: READY-WITH-GAPS.** Live arbitration is fair inside a priority bucket
and has a starvation escape, but priority is caller-controlled, the escape takes
ten days, and the whole-farm plan does not feed the queue.
Evidence: source-verified; runtime-probed: none.

## High

### F1 - Priority is caller-supplied with no engine clamp

- Evidence: `src/farmbench/engine/scheduler/work-orders.ts#createWorkOrder`
  sets `priority: input.priority ?? 0` from
  `src/farmbench/engine/scheduler/work-orders.ts#CreateWorkOrderInput`
  (work-orders.ts:544, 645). Live comparator:
  `src/farmbench/engine/scheduler/work-orders.ts#sortWorkOrders`
  (work-orders.ts:1539-1540), used at scheduler/index.ts:1247 via
  `selectNextQueuedOrder`.
- Impact: one enterprise can pin priority above all others; fairness then rests
  entirely on the 40-tick escape.
- Fix: derive priority from operation/urgency in `createWorkOrder` or clamp it
  to a published small range; keep emergency overrides explicit and logged.

## Medium

### F2 - Whole-farm plan is not an order source

- Evidence: `src/farmbench/engine/farm-plan.ts#recordFarmPlan` writes only
  `extendedSystems.farmPlan` (farm-plan.ts:94-157); tool
  `record_farm_plan` in `src/farmbench/tools/registry/farm-plan.ts` (97.1).
- Impact: the documented intake path for enterprise intentions produces no
  queued work; an agent may believe it scheduled work when it only filed a budget.
- Fix: either correct the doc claim or add an explicit plan-to-proposals step
  that the agent still activates.

### F3 - Ten-day starvation window

- Evidence: `STARVATION_WAIT_TICKS = 40` (work-orders.ts:1716) consumed by
  `selectNextQueuedOrder` (work-orders.ts:1731-1737).
- Impact: a second enterprise can be idle for ten days in a 365-day season.
- Fix: age by priority-adjusted wait, or lower the threshold for orders with a
  near due day.

### F4 - Enterprise identity missing from the observation

- Evidence: `WorkOrderObservation` (observe.ts:1949-1959) omits
  `enterpriseId`, while the comparator groups on it (work-orders.ts:1572).
- Fix: add `enterpriseId` to the observation projection.

## Low

### F5 - No fairness evidence artifact

- Evidence: scripted-year baseline records NAV/hashes only
  (`docs/reference/scripted-year-baseline.json`,
  `scripts/check-reference-year.ts`).
- Fix: publish per-enterprise wait percentiles in the reference report.

## Verified working (not findings)

- `sortWorkOrders` interleaves enterprises per priority bucket
  (work-orders.ts:1553-1597).
- `preemptForHigherPriority` is reachable from dispatch
  (scheduler/index.ts:1682; work-orders.ts:1640-1682).
- Overdue priority bumps are capped (`OVERDUE_BUMP_CAP` in carry-over.ts).
