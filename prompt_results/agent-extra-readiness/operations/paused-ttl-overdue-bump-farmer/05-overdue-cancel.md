# Stage 5 — Overdue cancel

Question: past `OVERDUE_AUTO_CANCEL_DAYS`, is the overdue order cancelled?

## What works (source-verified)

- `src/farmbench/engine/scheduler/carry-over.ts#OVERDUE_AUTO_CANCEL_DAYS` = 21 (`:108`).
  `overdueCancelDue` (`:550-559`) requires the order to be non-terminal and overdue, then
  `overdueDays(order, day, yearIndex) > 21`.
- `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` Night pass calls
  `overdueCancelDue` (`:2402-2406`) and, when true, calls
  `cancelWorkOrder(carried, 'overdue_window_closed')` (`:2408`), emits an `OVERDUE_ORDER`
  notice (`:2409-2416`), and restores an abandoned transplant batch (`:2442-2455`).
- `dueYearIndex` is anchored on the first overdue Night (`:2382-2390`) so the 21-day horizon
  uses absolute days across the year boundary; `absoluteDueDay`
  (`work-orders.ts#absoluteDueDay`, `:1618-1621`) is the shared date authority.
- The cancel is a real terminal status change persisted at `scheduler/index.ts:2456`.

## What is broken (findings F3, F5)

- **Boundary drift:** `overdueCancelDue` uses `> 21`, so the order cancels on the **22nd** day
  past due. The pause TTL uses `>= 21` via `isPastAutoCancelThreshold` (`:99-101`). Both
  constants are 21 and `lat.md/scheduler.md#Carry-over and resume` (`:69`) says overdue orders
  "cancel at `OVERDUE_AUTO_CANCEL_DAYS` days", i.e. day 21. The prompt's phrasing "past"
  matches the code, but the two horizons cannot be predicted from one rule. Fix: pick one
  convention and share a comparator.
- **Priced path bypass:** the Night horizon cancel calls `cancelWorkOrder` directly
  (`scheduler/index.ts:2408`) instead of `carry-over.ts#applyResumeCancel` (`:750-796`), which
  is the notice/sunk-cost path used by `applyResumeDecisionPlan` (`:2224`) and the tools
  (`registry/scheduler.ts:413`, `:1394`). Today `autoResumeDecision` always returns
  `sunkCostCents: 0` on cancel, so there is no ledger difference; the observable difference
  is notice code (`OVERDUE_ORDER` vs `WEATHER_WINDOW_CLOSED`). Low severity, but a parity seam.

## Fix

- `carry-over.ts#overdueCancelDue` (`:557`): use `>= OVERDUE_AUTO_CANCEL_DAYS` (via a shared
  comparator) and update `lat.md/scheduler.md:69` to state the exact boundary.
- Route the horizon cancel through one cancel helper (or document the differing notice code
  as intentional).

## Evidence

Live-caller chain: `carry-over.ts#overdueCancelDue ← scheduler/index.ts#createSchedulerSystem
(:2402)`; comparison at `carry-over.ts:557` (`>`) vs `carry-over.ts:100` (`>=`).
No runtime probe was run; the day-22 result follows from `isOverdue` (`work-orders.ts:1624`)
and `overdueDays` (`carry-over.ts:529`) arithmetic.
