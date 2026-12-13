# Stage 4 - Overdue bump

Let an order go overdue and confirm the priority bump stops at `OVERDUE_BUMP_CAP`.

## What works

- `OVERDUE_BUMP_CAP = 7` (`carry-over.ts:123`).
- Overdueness is absolute-day based: `overdueDays` uses `absoluteRunDay(currentYearIndex, currentDay) - absoluteDueDay(order)` when the year index is supplied (`carry-over.ts:546-560`), and `absoluteDueDay` anchors a dated order's due year the first Night it is observed overdue (`scheduler/index.ts:2310-2318`, "The stored year keeps the absolute-day math correct across the crop-year boundary").
- The Night pass increments `priority` and `overdueBumps` only while `bumps < OVERDUE_BUMP_CAP`, always emits an `OVERDUE_ORDER` notice, and distinguishes "priority raised" from "bump budget spent, priority held" (`scheduler/index.ts:2340-2370`).
- `overdueCancelDue` cancels past `OVERDUE_AUTO_CANCEL_DAYS` (`carry-over.ts:568-576`), and the observation reports `overdueDays`, `overdueBumps` and `bumpCap` (`observe.ts:3148-3154`).

## What is missing

- Nothing found. The bump counter is persisted on the order and the cap is checked before every increment, so the cap cannot be exceeded after the boundary (or within a year).

## Verdict

Functional.
