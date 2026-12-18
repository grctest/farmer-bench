# Stage 3 - Position fields

**Stage question:** does `FuturesPosition` store `expiryDay`/`expiryYearIndex`,
and does settlement read them?

## Evidence (source-verified)

`src/farmbench/engine/markets.ts#FuturesPosition` declares `expiryDay` and
`expiryYearIndex` as required fields beside `crop`, `quantityBu`, `side`,
`entryPriceCents`, `marginCents`, and optional `markCents`, `unrealizedCents`,
`lastMarkYearIndex`, `lastMarkDay`, `marginCallDeadlineDay`,
`marginCallYearIndex`.

Readers (live-caller chains):

- `src/farmbench/engine/market-system.ts#settleExpiredFutures` filters on
  `expiryYearIndex`/`expiryDay` and prices with `futuresMarkPriceCents`, which
  reads the same pair: `createMarketSystem` (Night) -> `settleExpiredFutures`.
- `#markFuturesToMarket` -> `futuresMarkOf` -> `markets.ts#futuresMarkPriceCents`:
  `createMarketSystem` (Night) -> `markFuturesToMarket`.
- `#enforceFuturesMaintenance` and `#depositFuturesMargin` -> `futuresMarkPriceCents`:
  `createMarketSystem` (Night) and the `deposit_futures_margin` tool.
- `src/farmbench/tools/registry/quotes.ts#getFuturesPositions`: returns the
  position with a live mark.
- `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices`: projects
  `expiryDay`/`expiryYearIndex` into the observation.
- `src/farmbench/tools/registry/finance.ts#upcomingNamedDeadlines` and
  `src/farmbench/engine/observe-alerts.ts#namedDeadlines`: `futures_expiry:<id>`
  with `close_position`.

## What works

- Expiry is stored and is the single discriminator for settlement, marks,
  deadlines and observation. Settlement at expiry equals the spot close by
  construction (`futuresMarkPriceCents` returns spot when remaining <= 0), so
  the entry quote's carry is delivered as part of realized P&L.

## What is broken or missing

- **FC-01:** no invariant validates `market.positions` at all -
  `src/farmbench/engine/state/invariants.ts#assertMarket` covers prices,
  profiles, close history and contracts, and `#assertUniqueIds` has no
  position entry - and ids are count-based, so duplicate ids are possible.
- **FC-09:** `markFuturesToMarket` persists `marginFloorCents`, which the
  `FuturesPosition` type does not declare; the doc comment still says "4%
  maintenance" while the live rate is 6%.

## Fixes

1. Add a `market.positions` invariant block (unique ids, expiry bounds,
   positive quantity/entry, non-negative margin) and a persisted id sequence
   (FC-01).
2. Declare `marginFloorCents` (or stop persisting it) and correct the comment
   (FC-09).
