# Stage 4 — Overdue bump

Does the priority bump stop at `OVERDUE_BUMP_CAP` after day 365?

**What works (`source-verified`).** `OVERDUE_BUMP_CAP = 7` (`carry-over.ts:57`) is enforced with a persisted per-order counter; `overdueDays` (`:402-417`) computes `absoluteRunDay(currentYearIndex, currentDay) - absoluteDueDay(order)` when the year index is present, so an order due in year N stays overdue in year N+1. The Night notice reflects cap exhaustion.

**What is broken/missing (`source-verified`).** `overdueDays` returns 0 when `dueDay === null` or `currentYearIndex === undefined` (`:410-413`), and `resumeWindowOpen` (`:438-448`) falls back to `currentDay <= order.dueDay` without the year index (`:444`). `absoluteDueDay` (`work-orders.ts:1293`) uses `dueYearIndex ?? 0`. See F2/F3.

**Fix.** Require the year index; backfill `dueYearIndex`; surface `overdueDays`/`overdueBumps`/`bumpCap` in `Observation`. See F1–F3 in `findings-and-fixes.md`.
