# 06 — Overdue cancel

## Question
Is `OVERDUE_AUTO_CANCEL_DAYS` honored before an overdue order cancels?

## Documented intent
`lat.md/scheduler.md:51,53`: overdue orders cancel at 21 days with a nightly bump capped at 7.

## Source-verified trace
`src/farmbench/engine/scheduler/carry-over.ts#OVERDUE_AUTO_CANCEL_DAYS:48 = 21`; `#overdueCancelDue:423-432` uses strict `>` (cancels at day 22). Live caller `src/farmbench/engine/scheduler/index.ts:1956-1970` cancels inline with `cancelWorkOrder(carried,'overdue_window_closed')` and notice `OVERDUE_ORDER`, **not** `applyResumeCancel` (sunk-cost booking). The paused TTL path at `:1901` uses `>= 21`.

## Verdict
**PARTIAL (Medium).** The horizon is enforced but one day later than the paused bound, and it uses a different cancel path that skips sunk-cost settlement. `OVERDUE_BUMP_CAP` is enforced at `:1973` (`bumps < 7`).

## Fix
Unify comparators via `isPastAutoCancelThreshold` and route both cancels through `applyResumeCancel` (or `autoResumeDecision`).

**Evidence:** source-verified (`carry-over.ts#overdueCancelDue:430`, `#OVERDUE_BUMP_CAP:57`, `scheduler/index.ts:1952-1991`, `:1901`).
