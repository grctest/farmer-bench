# Stage 4 - Nightly life and deadlines

## Evidence matrix

| Item | Detail | Source | Evidence |
|---|---|---|---|
| Night caller | `markFuturesToMarket` then `enforceFuturesMaintenance` | `engine/market-system.ts:436-442` | source-verified |
| Nightly mark | persists `markCents`, `unrealizedCents`, mark day/year | `market-system.ts:1725-1756` | source-verified |
| Maintenance check | equity vs standing-aware floor | `market-system.ts:1235-1241` | source-verified |
| Margin call | deadline day + 3, notice `MARGIN_CALL` | `market-system.ts:1246-1277`, `:1122-1123` | source-verified |
| Cure window | `FUTURES_MARGIN_CURE_DAYS = 3` | `market-system.ts:1122` | source-verified |
| Forced liquidation | after overdue, settle margin/P&L, remove position, notice | `market-system.ts:1278-1312` | source-verified |
| Expiry | `settleExpiredFutures` at Night | `market-system.ts:1763-1850` | source-verified |
| Deadline wall | futures expiry only | `engine/observe-alerts.ts:583-590` | source-verified |

## Trace

Night order is: settle expired -> mark -> enforce maintenance -> limit orders -> options. The mark is persisted before maintenance is enforced, so the equity test uses a same-Night mark (or recomputes one). A first breach records an absolute deadline (`marginCallYearIndex` + `marginCallDeadlineDay`). The deadline is overdue when the year differs or the day is reached; liquidation then releases margin, realizes the loss (payables for any excess) and deletes the position.

## Gap

`namedDeadlines` publishes only the futures **expiry**, not the margin-call deadline. The notice carries the cure tool, but the deadline wall an agent scans does not show it.

## Stage verdict

**Partially functional.** Lifecycle, deadline and non-destructive cure path exist; the margin-call deadline is not on the deadline wall.
