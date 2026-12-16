# Stage 3 — Position fields

**Question:** does `FuturesPosition` store `expiryDay`/`expiryYearIndex`, and
does settlement read them?

## What the source shows

- `src/farmbench/engine/markets.ts#FuturesPosition` declares `expiryDay`,
  `expiryYearIndex`, `entryPriceCents`, `quantityBu`, `side`, `marginCents` and
  optional mark/call fields.
- Readers: `#futuresMarkPriceCents` (remaining days from expiry),
  `market-system.ts#settleExpiredFutures` (expiry filter),
  `#futuresMaintenanceFloorCents`/mark, and `close_position`.
- `buy_futures` writes both fields, normalizing a delivery day behind today to
  next year.

## Verdict

**Works.** Expiry is persisted and is the sole determinant of the term-structure
position. No gap.

## Evidence

Source-verified: `engine/markets.ts#FuturesPosition`,
`#futuresMarkPriceCents`, `engine/market-system.ts#settleExpiredFutures`.
