# Stage 3 — Machine hold

Does the machine hold survive the boundary and elapse correctly?

**What works (`source-verified`).** `MACHINE_HOLD_DAYS = 5` (`carry-over.ts:27`); `isStale` (`carry-over.ts:280-289`) delegates to `pausedDays(..., currentYearIndex)` and uses the absolute-day result, so a hold started in year N remains eligible for release on day N+1. `src/farmbench/core/calendar.ts#absoluteRunDay` (`:94`) supplies the monotonic key.

**What is broken/missing (`source-verified`).** The strict `> MACHINE_HOLD_DAYS` boundary (`:288`) is undocumented in `lat.md/scheduler.md`, which says "5 days"; and a null `pausedYearIndex` yields `pausedDays = 0` (`:268`), so the hold never elapses (F3). The agent cannot see remaining hold days (F1).

**Fix.** Document `> 5` in `lat.md/scheduler.md`, backfill null year indices, and expose `machineHoldRemainingDays` in `Observation`. See F1/F3/F4 in `findings-and-fixes.md`.
