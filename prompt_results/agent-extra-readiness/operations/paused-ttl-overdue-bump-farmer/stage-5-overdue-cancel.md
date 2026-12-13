# Stage 5 - Overdue cancel

## Constant

`OVERDUE_AUTO_CANCEL_DAYS = 21` (`src/farmbench/engine/scheduler/carry-over.ts:114`), enforced by `overdueCancelDue` (`:564-573`):

```
isOverdue(order, day, yearIndex) && overdueDays(order, day, yearIndex) > OVERDUE_AUTO_CANCEL_DAYS
```

Live caller: the Night pass (`src/farmbench/engine/scheduler/index.ts:2331-2346`), which cancels with reason `overdue_window_closed` and an `OVERDUE_ORDER` notice.

## Is the horizon enforced?

Yes, terminal orders are excluded by `isOverdue` (`work-orders.ts:1577-1592`), the cancel is a real `cancelWorkOrder`, and the order stops being bumped afterwards. The due-year anchoring just before it (`index.ts:2306-2317`) keeps the absolute-day math stable across the crop-year boundary.

## Boundary defect

The comparison is strict `>` while the constant's own comment says "an order this many days past its due day is auto-cancelled" (`carry-over.ts:110-113`) and `lat.md/scheduler.md#Carry-over and resume` says orders "cancel at `OVERDUE_AUTO_CANCEL_DAYS` days". At exactly 21 days overdue the order survives one more night and is cancelled at 22 (F2). Contrast the paused TTL, which cancels at exactly 21 (`>=`).

## Fix

Use `>=` in `overdueCancelDue` (or document the intentional off-by-one), and keep one boundary convention across both caps.
