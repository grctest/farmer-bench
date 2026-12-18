# Stage 4 — Overdue bump

Question: nightly, is an overdue order's priority raised by at most `OVERDUE_BUMP_CAP`?

## What works (source-verified)

- `src/farmbench/engine/scheduler/carry-over.ts#OVERDUE_BUMP_CAP` = 7 (`:117`).
  `overdueDays` (`:529-544`) returns whole days past the absolute due day;
  `work-orders.ts#isOverdue` (`:1624-1639`) requires `dueDay !== null`, `currentDay > dueDay`
  (absolute-day aware) and a non-terminal status.
- `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` Night pass (`:2398-2437`):
  for each overdue order not past the cancel horizon, it reads `carried.overdueBumps ?? 0`,
  and only while `bumps < OVERDUE_BUMP_CAP` increments both `priority` and `overdueBumps`
  by exactly one (`:2418-2425`). At or above the cap it emits a "bump budget spent,
  priority held" notice (`:2432-2435`) and does not change priority. This is a bounded,
  persisted visibility boost, not a runaway.
- `WorkOrderState#overdueBumps` (`work-orders.ts#WorkOrderState`, `:514-520`) persists the
  consumed budget; `carry-over.ts#reorderWorkOrder` (`:482-491`) is the manual-priority path
  and leaves the budget untouched.
- The observation publishes the cap and current bumps
  (`observe.ts#carryoverObservation`, `:3770-3773`; `CarryoverObservation`, `:3631-3634`), so
  the agent can see the remaining budget.

## What is thin / by design

- `overdueBumps` never resets. This was a prior finding (F6). The current source explicitly
  documents this as intentional: `work-orders.ts:515-519` — "Reset is unnecessary: the budget
  is lifetime per order." So a manual `reorderWorkOrder` cannot restore the bump budget,
  which is consistent with a per-order lifetime cap. Not a defect now.
- Bumps apply to every non-terminal dated order, including `proposed`/`queued` orders, not
  only dispatched work. That widens "visibility" but stays inside the cap.
- For a paused order that is also overdue, the TTL cancel (Stage 3) runs first in the same
  Night pass, so bump and cancel do both fire on that tick; the order is cancelled before a
  22nd-day overdue bump. No unbounded stack results.

## Fix

- No functional fix required for the cap. If a per-season (rather than lifetime) budget is
  wanted, reset `overdueBumps` on manual `reorderWorkOrder` and update the explicit design
  note at `work-orders.ts:515-519`.

## Evidence

Live-caller chain: `carry-over.ts#overdueDays (:529)` and `#overdueCancelDue (:550)` ←
`scheduler/index.ts#createSchedulerSystem (:2402, :2415, :2419)`; cap constant read at
`scheduler/index.ts:2419,2433` and `observe.ts:3772`. No runtime probe was run.
