# 05 — Overdue cancel

## Question
Past `OVERDUE_AUTO_CANCEL_DAYS`, is the overdue order cancelled?

## Documented intent
`lat.md/scheduler.md:51`: overdue orders cancel at 21 days with `overdue_window_closed`.

## Source-verified trace
`src/farmbench/engine/scheduler/carry-over.ts#OVERDUE_AUTO_CANCEL_DAYS:48 = 21`; `#overdueCancelDue:423-432` uses strict `>` (cancels at day 22). Live caller `src/farmbench/engine/scheduler/index.ts:1956-1970` cancels inline with `cancelWorkOrder(carried,'overdue_window_closed')` and `OVERDUE_ORDER` notice — not `applyResumeCancel` (no sunk-cost booking). The paused TTL path at `:1901` uses `>= 21`.

## Verdict
**PARTIAL (Medium).** Enforced, but one day later than the paused bound and via a generic cancel that skips sunk-cost settlement.

## Fix
Align the comparator with `isPastAutoCancelThreshold` and route through `applyResumeCancel`.

**Evidence:** source-verified (`carry-over.ts:48,423-432`, `scheduler/index.ts:1952-1970`, `:1901`).
