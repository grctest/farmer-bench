# Stage 5 - Maintenance and forced liquidation

Does `enforceFuturesMaintenance` trigger a margin call and a forced `close_position` at the right threshold?

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Verdict |
|---|---|---|---|
| Maintenance rate is 6% | `FUTURES_MAINTENANCE_MARGIN_RATE` `src/farmbench/engine/markets.ts:128-133` | source-verified | Pass |
| Standing-aware floor | `futuresMaintenanceFloorCents` `src/farmbench/engine/market-system.ts:1110-1119` | source-verified | Pass with defect |
| Call is raised below floor | `enforceFuturesMaintenance` `market-system.ts:1219-1277` | source-verified | Pass |
| Cure window is 3 nights | `FUTURES_MARGIN_CURE_DAYS` `market-system.ts:1121-1123` | source-verified | Pass |
| Forced liquidation posts balanced entries | `market-system.ts:1279-1311` | source-verified | Pass |
| Deadline is cleared when equity recovers | `market-system.ts:1241-1245` | source-verified | Fail |

## Trace

- Public tools: `deposit_futures_margin` (phase `*`, cures), `close_position` (voluntary), `get_futures_positions` (observe).
- Night caller: `enforceFuturesMaintenance` at `market-system.ts:442`, after marks.
- Threshold: `equity = marginCents + unrealized`, `floor = round(mark * qty * 6% * standingFactor)`.
- Notice: `MARGIN_CALL` with `enablingTool: deposit_futures_margin` and the deadline (`:1263-1274`).
- Liquidation: when `clock.day >= marginCallDeadlineDay` (or a year change), posts `futuresSettlementEntries` and removes the position (`:1287-1311`).
- Persisted state: `marginCallDeadlineDay`, `marginCallYearIndex`.

## What works

The threshold, the call notice, the cure tool and the liquidation all have live callers. Liquidation realizes the loss through the same balanced helper as a voluntary close.

## What is broken

1. **Stale call deadline.** If the mark recovers above the floor, the position keeps its `marginCallDeadlineDay`; a later dip is liquidated immediately because `clock.day >= oldDeadline`, without a fresh 3-night window.
2. **Wrong counterparty.** The standing factor reads `COUNTERPARTY.processor` reputation (`:1116`) for what is a futures broker/clearing relationship.
3. **Observation mismatch.** The observation floor uses entry price and ignores the standing factor (see stage 1).
4. **No margin-call deadline in the observation slice.** It is only visible on the raw position row and in notices.

## How to fix

Clear `marginCallDeadlineDay`/`marginCallYearIndex` whenever `equity >= floor`. Key the broker standing to a futures/broker counterparty. Report the enforced floor in observation. Add the deadline to `marketPositions.futures[]`.
