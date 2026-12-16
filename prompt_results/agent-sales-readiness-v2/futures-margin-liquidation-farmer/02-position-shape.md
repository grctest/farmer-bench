# Stage 2 — Position shape

**Question:** does `FuturesPosition` carry quantity, entry price and margin
fields that settlement reads?

## What the source shows

`src/farmbench/engine/markets.ts#FuturesPosition` declares `id`, `crop`,
`expiryDay`, `expiryYearIndex`, `quantityBu`, `side`, `entryPriceCents`,
`marginCents`, optional `markCents`, `unrealizedCents`, `lastMarkYearIndex`,
`lastMarkDay`, `marginCallDeadlineDay` and `marginCallYearIndex`.

Settlement reads `quantityBu`, `entryPriceCents`, `marginCents`, `side`,
`expiryDay`/`expiryYearIndex` in `futuresSettlementEntries`,
`futuresMarkPriceCents`, `settleExpiredFutures`, `enforceFuturesMaintenance` and
`close_position`.

Gap: `markFuturesToMarket` writes a `marginFloorCents` property onto each position
(`market-system.ts`, marked map), but `FuturesPosition` does not declare it. The
property still reaches canonical state through the spread object.

## Verdict

**Works with a type-hygiene gap (F2).**

## Evidence

Source-verified: `engine/markets.ts#FuturesPosition`,
`engine/market-system.ts#markFuturesToMarket`.
