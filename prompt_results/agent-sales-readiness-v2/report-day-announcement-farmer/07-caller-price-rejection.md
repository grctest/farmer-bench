# Stage 7 — Caller-price rejection

**Question:** can the agent sell at the engine-derived post-report quote, with
any forged caller price rejected?

## What the source shows

- `sell_spot` reports price-like arguments through
  `markets-tool-sell-spot.ts#attemptedSpotPriceArgs`, built from
  `src/farmbench/engine/markets.ts#IGNORED_SALE_PRICE_ARGS` (14 keys).
- `src/farmbench/engine/markets.ts#sellSpotLot` ignores `priceCentsPerUnit`
  unless `priceIsStateDerived` is true; the authoritative quote is
  `spotQuoteForLot`, which reads the post-report `pricesCents`. A sample-grade
  lot always settles at the engine quote.
- The limit-order executor passes the canonical lot quote as state-derived, and
  the caller's limit is only the crossing threshold
  (`market-system.ts#settleLimitOrdersNight`: `quoteCents >= limitCents`).

## Verdict

**Works.** A forged price cannot capture or erase the report-day move; only the
engine close prices the sale.

## Evidence

Source-verified: `markets.ts#sellSpotLot`, `#IGNORED_SALE_PRICE_ARGS`,
`market-system.ts#settleLimitOrdersNight`.
