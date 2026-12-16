# Stage 4 — Nightly life and deadlines (futures)

Verdict: **Partially functional**. Evidence class: **source-verified**.

| Gate | Evidence | Result |
|---|---|---|
| Nightly mark | `src/farmbench/engine/market-system.ts#markFuturesToMarket` / `#nightlyPositionMarks` read the engine close | Pass |
| Maintenance call | Below `#futuresMaintenanceFloorCents` → sets `marginCallDeadlineDay = clock.day + FUTURES_MARGIN_CURE_DAYS` (3) and a `MARGIN_CALL` notice naming `deposit_futures_margin` | Pass |
| Cure | `#depositFuturesMargin` only clears the call when equity after deposit reaches the standing-aware floor | Pass |
| Forced liquidation | After the deadline, `futuresSettlementEntries` releases margin, realizes loss and emits a notice | Pass |
| Year boundary | The check compares only `clock.day >= marginCallDeadlineDay`; `marginCallYearIndex` is stored but never read | **Gap (FUT-C)** |

Finding **FUT-C** (Medium): a call set in the last three days of a year gets a deadline > 365 and can never trigger liquidation in that year; in the next year the day comparison can fire early or late depending on the stored day. Fix: compare `yearIndex * 365 + day` against `marginCallYearIndex * 365 + marginCallDeadlineDay`. Positive regression: a day-360 call is liquidated on day 363. Negative regression: a day-5 call in the next year is not liquidated before its deadline.
