# Stage 3 — Reference move

**Question:** does `commodityReferenceMovePct` compute a seeded move from the
actual evening close?

## What the source shows

- `src/farmbench/engine/input-market.ts#commodityReferenceMovePct(marketPriceCents,
  profileBaseCents)` returns
  `((marketPriceCents - profileBaseCents) / profileBaseCents) * 100`, with 0 for
  non-finite inputs, a non-positive base or a non-positive market price.
- Callers feed it the persisted corn close and corn profile base:
  `marketPriceCents = marketRef.pricesCents['corn']`,
  `profileBaseCents = marketRef.priceProfiles?.['corn']?.basePriceCents`
  (`placeInputOrder`, `market-input-quote.ts#inputMarketQuote`,
  `markets.ts` board, `machinery.ts#dieselQuoteCentsPerL`).
- The close comes from `src/farmbench/engine/markets.ts#stepMarketPrices`, which
  is seeded and evening-only. The move is therefore deterministic per seed/day,
  but it is a *deviation from base*, not a seeded draw of its own.

## Verdict

**Works.** The reference is the real close; the denominator is the catalog base
profile. It is corn-only by design (the docstring calls corn the benchmark row
crop), which is a simplification rather than a broken leg.

## Evidence

Source-verified: `engine/input-market.ts#commodityReferenceMovePct`,
`engine/markets.ts#stepMarketPrices`.
