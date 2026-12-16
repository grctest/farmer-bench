# Stage 7 — Caller-price rejection

**Question:** is a caller-supplied spike price rejected in favour of the engine
quote?

## What the source shows

- `src/farmbench/engine/markets.ts#sellSpotLot` settles
  `effectiveGradeForLot(lot) === 'sample' || !priceIsStateDerived
  ? authoritativePriceCents : priceCentsPerUnit`; `authoritativePriceCents`
  comes from `spotQuoteForLot`.
- `IGNORED_SALE_PRICE_ARGS` covers 14 price-like keys on `sell_spot`, and the
  tool echoes them as ignored arguments
  (`markets-tool-sell-spot.ts#attemptedSpotPriceArgs`).
- Limit fills pass the canonical quote as state-derived; the limit is only a
  threshold.

## Verdict

**Works.** A caller cannot claim the spike price or any other mark.

## Evidence

Source-verified: `engine/markets.ts#sellSpotLot`, `#IGNORED_SALE_PRICE_ARGS`,
`engine/market-system.ts#settleLimitOrdersNight`.
