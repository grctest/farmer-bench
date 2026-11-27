# Stage 4 — Overdue bump

**Design claim.** `lat.md/scheduler.md#Carry-over and resume`: overdue orders gain one priority bump per night up to `OVERDUE_BUMP_CAP = 7`, then hold; they auto-cancel at 21 days overdue.

**Source-verified implementation.** `engine/scheduler/index.ts#runScheduler` Night pass:
- `overdueDays(carried, completedClock.day, completedClock.yearIndex)` (`index.ts:1969`, helper `carry-over.ts:402-417` uses `absoluteDueDay` and `absoluteRunDay` when a year index is supplied);
- `overdueCancelDue` (`:1956-1961`, helper `carry-over.ts:423-432`, `> OVERDUE_AUTO_CANCEL_DAYS = 21`) cancels with `overdue_window_closed`;
- otherwise `bumps = carried.overdueBumps ?? 0`; if `bumps < OVERDUE_BUMP_CAP`, priority increments and `overdueBumps` increments (`:1972-1979`); when the budget is spent, the notice says "bump budget spent, priority held" (`:1987-1989`).

Due-year anchoring is explicit at `:1933-1941`: when an order first becomes overdue, `dueYearIndex` is set from `completedClock.yearIndex` so absolute-day math stays correct across the boundary.

**What works.** The bump is strictly capped at 7 per order (persisted in `overdueBumps`), the notice reflects the cap state, and the auto-cancel horizon uses absolute days. No runaway priority past day 365.

**What is broken/missing.** The cap value is surfaced in `tools/registry/scheduler.ts:1092,1121` (`autoCancelPausedDays`) but there is no corresponding `overdueBumpCap` field in the agent's observation; the agent cannot see current `overdueBumps` unless raw work orders include it. No runtime probe was run, so the exact day-365 boundary behavior is a static claim.

**Fix.** Include `overdueBumps` and `OVERDUE_BUMP_CAP` in the proposed `carryover` observation view, and add a fixed-seed golden test that pauses an order across the boundary and asserts `overdueBumps <= 7`.

**Evidence class:** source-verified. No runtime probe run.
