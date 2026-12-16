# Stage 5 — Overdue cancel

Question: past `OVERDUE_AUTO_CANCEL_DAYS`, is the overdue order cancelled?

## What works

- **source-verified** `OVERDUE_AUTO_CANCEL_DAYS = 21` (carry-over.ts:108) and
  `overdueCancelDue` requires `isOverdue(...) && overdueDays(...) > 21` (:550-559); terminal
  orders are excluded by `isOverdue`.
- **source-verified** the Night pass cancels with reason `overdue_window_closed` and an
  `OVERDUE_ORDER` notice when due (`scheduler/index.ts:2405-2416`), and `dueYearIndex` is anchored
  on the first overdue Night so cross-year math is absolute (`:2383-2394`).

## Gaps

- The boundary is strict `>`: an order cancels on the 22nd overdue day, while the paused TTL cancels at exactly 21. The two constants are documented as mirroring each other (carry-over.ts:105-108), so the one-day difference is an inconsistency.
- Cancellation goes straight to `cancelWorkOrder`, bypassing the `autoResumeDecision` sunk-cost booking (`applyResumeCancel`), so an overdue planting order's committed cost is not booked as the resume-cancel path would.

## Fix

- Compare `>=` (or document the strictness), and route the overdue cancel through the same cancel helper that books sunk cost.
