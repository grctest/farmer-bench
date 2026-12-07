# Stage 3 - TTL boundary

At `AUTO_CANCEL_PAUSED_DAYS`, does a paused order cancel at the bound and not before?

## Evidence matrix

| Dimension | Result |
|---|---|
| Tool/schema | No tool; Night carry-over policy in the scheduler system. |
| Registration/availability | `AUTO_CANCEL_PAUSED_DAYS = 21` (`src/farmbench/engine/scheduler/carry-over.ts:96`). |
| Handler | Night block: if paused, `pausedDay !== null`, and `pausedDays(...) >= AUTO_CANCEL_PAUSED_DAYS`, call `cancelWorkOrder(carried, 'stale_paused_order')` and push `STALE_PAUSED_ORDER` (`src/farmbench/engine/scheduler/index.ts:2145-2162`). |
| Engine mutation | Status becomes `cancelled`; machine and operator bindings are released (`src/farmbench/engine/scheduler/work-orders.ts:834-846`). |
| Scheduler/Night caller | `createSchedulerSystem` -> Night carry-over block (`src/farmbench/engine/scheduler/index.ts:2134-2162`). |
| Persisted state/invariants | Cancelled order persists; `restoreTransplantBatchAfterAbandonedPlanting` runs for a newly cancelled order (`src/farmbench/engine/scheduler/index.ts:2247-2262`). |
| Observation/alert | `STALE_PAUSED_ORDER` notice with the paused-day count. |
| Ledger/NAV | **No posting.** Unlike `applyResumeCancel`, this path books no sunk cost (`src/farmbench/engine/scheduler/carry-over.ts:759-805`). |
| Source symbol | `src/farmbench/engine/scheduler/index.ts` Night carry-over block; `src/farmbench/engine/scheduler/carry-over.ts#isPastAutoCancelThreshold`. |
| Evidence class | source-verified. |

## Trace

The bound is enforced at `>= 21` days and the same comparator is exported for `autoResumeDecision` (`src/farmbench/engine/scheduler/carry-over.ts:105-107`, used at `640-670`), so the read and mutate paths agree on the day. The pause cannot expire one day early.

However, the Night cancel is a separate implementation from the documented single cancel path:

- It does not call `autoResumeCancel`/`applyResumeCancel`, so `sunkCostCents` is never booked and the notice code is `STALE_PAUSED_ORDER`, not `WEATHER_WINDOW_CLOSED`.
- It ignores `cancelParityKindForOrder`, even though the carry-over comment says cancelled-order kind comes only from that helper (`src/farmbench/engine/scheduler/carry-over.ts:72`, `345-354`).

The 21-day cap itself works; the settlement parity does not. See finding F13-1.
