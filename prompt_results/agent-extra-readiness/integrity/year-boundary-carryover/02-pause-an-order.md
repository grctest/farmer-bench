# Stage 2 — Pause an order

Does paused-order TTL accumulate continuously across the year boundary?

**What works (`source-verified`).** `src/farmbench/engine/scheduler/carry-over.ts#pausedDays` (`:260-277`) computes `absoluteRunDay(currentYearIndex, currentDay) - absoluteRunDay(order.pausedYearIndex, order.pausedDay)` when the year index is supplied. `AUTO_CANCEL_PAUSED_DAYS = 21` (`:30`) and `overdueCancelDue` (`:423-431`) use the same absolute-day comparator.

**What is broken/missing (`source-verified`).** `currentYearIndex?` is optional and falls back to crop-year subtraction (`carry-over.ts:269-271`); `pausedDays` returns 0 when `pausedDay`/`pausedYearIndex` are null (`:268`). Live callers pass the index, but future callers are not forced to (F2), and a legacy paused order with null `pausedYearIndex` ages as 0 indefinitely (F3).

**Fix.** Require the year index in the signature or throw on a non-initial clock without it; backfill `pausedYearIndex` on state load/migration. See F2/F3 in `findings-and-fixes.md`.
