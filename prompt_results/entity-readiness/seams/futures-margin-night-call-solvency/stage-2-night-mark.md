# Stage 2 - Night mark

Verdict: **fully functional** (source-verified ordering).

The Night pass settles expiry, marks every position once, then enforces
maintenance in that order.

## Evidence matrix

| Item | Value |
| --- | --- |
| Night caller | `src/farmbench/engine/market-system.ts:436-445` (`clock.phase === 'night'`) |
| Order | `settleExpiredFutures` (:440) -> `markFuturesToMarket` (:441) -> `enforceFuturesMaintenance` (:442) |
| Mark authority | `markFuturesToMarket` `market-system.ts:1725` using `futuresMarkPriceCents` (`markets.ts:664`) |
| Persisted mark | `markCents`, `unrealizedCents`, `lastMarkYearIndex`, `lastMarkDay` (`market-system.ts:1740-1750`) |
| Settlement entries | `futuresSettlementEntries` `market-system.ts:1060` |
| Observation | `MARGIN_CALL` / `MARGIN_LIQUIDATION` notices (`market-system.ts:1263-1274`, `:1300-1310`) |
| Evidence class | source-verified |

## Trace

- `settleExpiredFutures` posts the expiry settlement and removes expired ids
  (`market-system.ts:1763-1850`), so the later enforcement loop cannot see a
  settled position - expiry and liquidation cannot both pay.
- `markFuturesToMarket` writes a mark for each position; it posts no cash, so
  realized P&L is booked only at close/expiry/liquidation.
- `enforceFuturesMaintenance` therefore reads the same-night mark (`:1227-1234`).
