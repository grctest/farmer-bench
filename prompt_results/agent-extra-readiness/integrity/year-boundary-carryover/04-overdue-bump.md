# Stage 4 - Overdue bump

## What this stage is for

Let an order go overdue and confirm that the nightly +1 priority bump stops at `OVERDUE_BUMP_CAP` and that `OVERDUE_AUTO_CANCEL_DAYS` still cancels it after the year boundary.

## Traced path

1. `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` Night block computes `isOverdue(carried, completedClock.day, completedClock.yearIndex)` (line 2399).
2. `src/farmbench/engine/scheduler/work-orders.ts#isOverdue` compares `absoluteRunDay(current)` against `absoluteDueDay(order)` (lines 1623-1639).
3. `absoluteDueDay` is `absoluteRunDay(order.dueYearIndex ?? 0, order.dueDay)` (lines 1611-1621).
4. Before the comparison, the Night pass anchors `dueYearIndex` to the current year the first time `now >= due` (scheduler lines 2379-2390).
5. If overdue, `overdueCancelDue` cancels at more than 21 overdue days, otherwise `overdueBumps` is incremented up to 7 (lines 2398-2438).
6. `overdueBumps` is persisted on the order and survives the boundary; `sortWorkOrders` consumes the raised `priority` (`work-orders.ts` lines 1541-1562), so the bump is a real decision input.
7. The observation publishes `overdueDays`, `overdueBumps`, `bumpCap` and `windowOpen` (`src/farmbench/engine/observe.ts` lines 3749-3784).

## What works

At helper level the cap is correct and boundary-safe: the budget is a persisted per-order counter, `isOverdue` and `overdueDays` both use absolute run days, and the cancel threshold uses the same absolute coordinate. If an order already carries a correct `dueYearIndex`, nothing resets at day 365.

## What is broken or missing for an agent

- **F-01 (High)**: no live path ever gives a work order a due date. `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` builds every crop order and never passes `dueDay` or `dueYearIndex` to `createWorkOrder` (lines 1262-1286). Every other `createWorkOrder` caller was traced - `engine/automation.ts` line 691 (passes `dueDay: null`), `engine/animal-enterprises.ts` line 785, `engine/agronomy-field-weather.ts` line 234, `tools/registry-work-orders.ts` line 1262, `tools/registry/scheduler.ts` lines 846 and 982 - and none supplies a due date. No scheduler tool schema accepts `dueDay` (`start_work_order`, `activate_work_order`, `pause_work_order`, `reorder_work_order`, `resume_work_order`, `set_resume_conditions`). The `dueDay` seen in `engine/custom-job-market.ts` line 171 belongs to a `ScheduledItemState`, and the resulting work order is a terminal `complete` record built by `contractorBookingWorkOrder` with `dueDay: null` (`engine/coop-system.ts` lines 872-893). Consequence: `overdueBumps` is always 0, `absoluteDueDay` is always null, and the bump/cancel policy plus its observation fields cannot change an agent decision.
- **F-05 (Medium)**: for orders that do have a due date (restored snapshots or direct API callers), `absoluteDueDay` assumes year 0 when `dueYearIndex` is absent, while the Night pass silently re-anchors it to the current year. In year 1 the same order can read as a year overdue during the day (tools, sort, window check) and as not overdue at Night. That is a deadline reset, not a continuous carryover.
- Related dead reads: `src/farmbench/engine/observe.ts` lines 412-421 and `src/farmbench/tools/work-order-planning.ts` lines 468-481 derive a pending harvest day from `order.dueDay`, which is always null for harvest orders, so the PHI harvest-day derivation is dead too.

## Fixes

- Preferred: add `dueDay`/`dueYearIndex` to `CreateWorkOrderInput` at the tool layer (for example an optional `due_in_days` on `start_work_order`, or derive a due day from the crop's final planting/harvest window) so overdue policy has a live producer; alternatively remove the overdue branch and its observation fields.
- When a due day is supplied, require an explicit `dueYearIndex` (or compute it from the current clock at creation) instead of defaulting to 0.
- Never move `dueYearIndex` forward once an order has been observed overdue; anchor it at creation.
- Add a regression test that creates an order in year 0 with a due date, crosses the boundary, and asserts bump cap 7 and cancel at the horizon.

## Cross-references

- `lat.md/scheduler.md#Carry-over and resume`
- `lat.md/core-primitives.md#Calendar`
- Findings: F-01, F-05
