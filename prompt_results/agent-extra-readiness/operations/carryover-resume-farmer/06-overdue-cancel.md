# 06 — Overdue cancel

## Question
Is `OVERDUE_AUTO_CANCEL_DAYS` honored before an overdue order cancels?

## Documented intent
Docs: overdue orders cancel at 21 days with a bounded nightly bump.

## Source-verified trace
`carry-over.ts#OVERDUE_AUTO_CANCEL_DAYS`:48; `overdueCancelDue`:423-432 uses strict `> 21`; live caller `scheduler/index.ts`:1956 → inline `cancelWorkOrder`:1962. `OVERDUE_BUMP_CAP`:57 enforced at :1973.

## Runtime probe
Not probed (requires overdue order).

## Verdict
**PARTIAL:** the horizon is enforced, but strictly after 21 days, while the paused TTL cancels at `>= 21` (`scheduler/index.ts`:1901). The two '21-day' bounds disagree by one day and use different cancel paths. The night overdue cancel also skips `applyResumeCancel` sunk-cost booking.

## Finding and fix
Align comparators via `isPastAutoCancelThreshold` and route through `applyResumeCancel`.

**Fix:** Medium
