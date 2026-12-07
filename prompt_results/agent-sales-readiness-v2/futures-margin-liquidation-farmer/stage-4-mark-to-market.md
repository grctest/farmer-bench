# Stage 4 - Mark-to-market

Does `futuresSettlementEntries` post a real P&L entry each night from the live close?

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Verdict |
|---|---|---|---|
| Nightly mark is persisted | `markFuturesToMarket` `src/farmbench/engine/market-system.ts:1725-1756` | source-verified | Pass |
| Mark is state-only, not cash | doc comment `market-system.ts:1719-1724` | source-verified | By design |
| Realized P&L posts at close/expiry | `futuresSettlementEntries` `market-system.ts:1060-1102`; callers `:1280`, `:1815`, `registry/markets.ts:1228` | source-verified | Pass |
| Night order marks before maintenance | `market-system.ts:440-443` | source-verified | Pass |
| Mark reads live close and expiry | `futuresMarkPriceCents` `markets.ts:664-693` | source-verified | Pass |

## Trace

- Night caller: `createMarketSystem` update, `next = markFuturesToMarket(next, clock)` then `enforceFuturesMaintenance` (`market-system.ts:441-442`).
- Persisted state: `markCents`, `unrealizedCents`, `lastMarkYearIndex`, `lastMarkDay`.
- Ledger: no cash entry on a mark; unrealized P&L only affects the maintenance equity test.
- Settlement: realized P&L posts once when the position closes, expires or is liquidated.

## What works

The nightly mark is real, uses the stored expiry, and feeds maintenance. It is idempotent in effect (recomputed, not accumulated).

## What is broken

There is no daily variation-margin cash posting. The prompt's expectation of a nightly cash P&L entry is not met; unrealized P&L stays a state field until close/expiry. That is internally consistent but means the cash book does not reflect mark moves day by day. It is a documented design choice, so Low.

## How to fix

If daily settlement is intended, post variation margin each Night against `margin` and reset the entry basis; otherwise keep the documented state-only mark and make the observation say so explicitly.
