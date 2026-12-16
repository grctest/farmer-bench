# Stage 6 — Overdue cancel

Question: is `OVERDUE_AUTO_CANCEL_DAYS` honored before an overdue order cancels?

## What works

- **source-verified** `OVERDUE_AUTO_CANCEL_DAYS = 21` (carry-over.ts:108) and
  `overdueCancelDue` requires `isOverdue(...) && overdueDays(...) > OVERDUE_AUTO_CANCEL_DAYS`
  (:550-559). Terminal orders are excluded by `isOverdue`.
- **source-verified** the Night pass checks it each night (`scheduler/index.ts:2405-2427`),
  cancels with reason `overdue_window_closed`, emits an `OVERDUE_ORDER` notice, and otherwise
  bumps priority by one while `overdueBumps < OVERDUE_BUMP_CAP` (7).
- **source-verified** `dueYearIndex` is anchored the first Night an order is observed overdue
  (`scheduler/index.ts:2383-2394`), so absolute-day math is correct across the year boundary.

## Gaps

- Boundary mismatch: a paused order is cancelled at exactly 21 paused days
  (`isPastAutoCancelThreshold` uses `>=`), while an overdue order needs 22 days (`>`), although
  the constant's comment says it "mirrors" the paused cap.
- The overdue bump raises `priority` with no observation of `overdueBumps` other than the view, and it is capped at 7; after the cap the order keeps its elevated priority (documented).

## Fix

- Use `>= OVERDUE_AUTO_CANCEL_DAYS` in `overdueCancelDue`, or document the deliberate off-by-one.
