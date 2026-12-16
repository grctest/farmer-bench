# Stage 4 — Mark-to-market

**Question:** does `futuresSettlementEntries` post a real P&L entry each night
from the live close?

## What the source shows

- `src/farmbench/engine/market-system.ts#markFuturesToMarket` runs each Night and
  persists `markCents`, `unrealizedCents`, `marginFloorCents` and the mark date.
  Its docstring is explicit: "Marks are state postings, not cash postings:
  realized P&L is still booked once at close or expiry by
  `futuresSettlementEntries`, so the two cannot double-count the same move."
- `futuresSettlementEntries(marginCents, pnlCents)` is called by
  `settleExpiredFutures`, by the forced-liquidation branch of
  `enforceFuturesMaintenance`, and by `close_position` (via the tool handler).
- The mark price is `futuresMarkPriceCents`, the same term-structure quote as
  entry, so the nightly evidence and the eventual settlement share one price.

## Verdict

**Works as designed.** The mark is not cash, but it is real state read by the
maintenance check; realized P&L is posted once at the settlement events. An
agent sees mark and unrealized P&L on the position.

## Evidence

Source-verified: `engine/market-system.ts#markFuturesToMarket`,
`#futuresSettlementEntries`, `#settleExpiredFutures`;
`engine/markets.ts#futuresMarkPriceCents`.
