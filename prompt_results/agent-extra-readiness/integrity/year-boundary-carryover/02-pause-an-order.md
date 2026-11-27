# Stage 2 — Pause an order

**Design claim.** Pausing starts a TTL that accumulates continuously, including across the crop-year boundary.

**Source-verified implementation.** `src/farmbench/engine/scheduler/carry-over.ts#pausedDays` (`:260-277`): returns 0 when `pausedDay === null || pausedYearIndex === null`; with no `currentYearIndex` it uses the legacy `currentDay - pausedDay` (`:269-271`); **with** `currentYearIndex` it computes
`absoluteRunDay(currentYearIndex, currentDay) - absoluteRunDay(order.pausedYearIndex, order.pausedDay)` (`:272-276`), clamped at 0. `absoluteRunDay` (`core/calendar.ts:94-102`) supplies the monotonic coordinate.

**Live callers with the year index.**
- Night scheduler: `engine/scheduler/index.ts:1898-1913` uses `pausedDays(carried, completedClock.day, completedClock.yearIndex) >= AUTO_CANCEL_PAUSED_DAYS` to cancel stale paused orders and logs the same value in the notice (`:1912`).
- Tool re-validation: `tools/registry/scheduler.ts#resumeContextFor` (`:1402-1420`) passes `currentYearIndex: state.clock.yearIndex` into `autoResumeDecision` at `:347`, `:1105`, `:1245`, which calls `pausedDays(order, context.currentDay, context.currentYearIndex)` (`carry-over.ts:513-517`).

**What works.** A pause set on day 360 of year 0 and resumed on day 5 of year 1 ages `5 + 5 = 10` days, not `-355`; the 21-day cap therefore survives the boundary. `isPastAutoCancelThreshold` is the single comparator shared by both paths (`carry-over.ts:39-41`, used at `index.ts:1901` and inside `autoResumeDecision:519`).

**What is broken/missing.** The two-argument form silently reverts to crop-year subtraction; any future caller that forgets `currentYearIndex` will see a negative/zero TTL after a boundary. No invariant or type forces the year index.

**Fix.** Make `currentYearIndex` required in `pausedDays`/`overdueDays`/`resumeWindowOpen`/`isStale` (update internal callers and tests), or throw when it is omitted on a non-initial clock.

**Evidence class:** source-verified. No runtime probe run.
