# 05 — Overdue cancel

## Question
Past `OVERDUE_AUTO_CANCEL_DAYS`, is the overdue order cancelled?

## Documented intent
Docs: overdue orders cancel at 21 days with `overdue_window_closed`.

## Source-verified trace
`carry-over.ts#OVERDUE_AUTO_CANCEL_DAYS`:48 = 21; `overdueCancelDue`:423-432 uses strict `> 21`; live caller `scheduler/index.ts`:1956-1970 cancels inline with notice `OVERDUE_ORDER`.

## Runtime probe
Not probed.

## Verdict
**PARTIAL (Medium):** enforced, but strictly after day 21 (at day 22), unlike the paused TTL's `>=21`, and via a generic cancel without sunk-cost booking.

## Finding and fix
Align comparator with `isPastAutoCancelThreshold` and route through `applyResumeCancel`.

**Fix:** Medium
