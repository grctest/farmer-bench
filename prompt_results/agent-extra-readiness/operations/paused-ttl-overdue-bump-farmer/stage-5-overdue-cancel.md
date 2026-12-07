# Stage 5 - Overdue cancel

Past `OVERDUE_AUTO_CANCEL_DAYS`, is the overdue order cancelled?

## Evidence matrix

| Dimension | Result |
|---|---|
| Tool/schema | No tool; Night carry-over policy. |
| Registration/availability | `OVERDUE_AUTO_CANCEL_DAYS = 21` (`src/farmbench/engine/scheduler/carry-over.ts:114`). |
| Handler | `overdueCancelDue` = overdue AND `overdueDays(...) > OVERDUE_AUTO_CANCEL_DAYS` (`src/farmbench/engine/scheduler/carry-over.ts:539-548`); Night block cancels with `overdue_window_closed` and an `OVERDUE_ORDER` notice (`src/farmbench/engine/scheduler/index.ts:2204-2222`). |
| Engine mutation | Status becomes `cancelled`; bindings released. |
| Scheduler/Night caller | `createSchedulerSystem` Night block. |
| Persisted state/invariants | `dueYearIndex` is anchored the first night an order is seen overdue so absolute-day math survives the year boundary (`src/farmbench/engine/scheduler/index.ts:2182-2193`). |
| Observation/alert | `OVERDUE_ORDER` notice says "auto-cancelled" with overdue days. |
| Ledger/NAV | No posting (same zero-sunk-cost style as the stale-pause cancel). |
| Source symbol | `src/farmbench/engine/scheduler/carry-over.ts#overdueCancelDue`; `src/farmbench/engine/scheduler/work-orders.ts#isOverdue`. |
| Evidence class | source-verified. |

## Trace

Overdue orders do close instead of pinning the queue head forever, and terminal orders are excluded by `isOverdue` (`src/farmbench/engine/scheduler/work-orders.ts:1535-1550`). The horizon is absolute-day based.

Boundary mismatch (finding F13-3): the comment says this mirrors `AUTO_CANCEL_PAUSED_DAYS`, but the paused cap cancels at `>= 21` while this one cancels at `> 21`. An order exactly 21 days overdue is therefore bumped and kept for one more night, cancelling on day 22. The two constants are equal but their comparators are not.

This stage is partially functional: the horizon is enforced, one day later than the mirrored cap.
