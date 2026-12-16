# Stage 6 — Caller-price rejection

**Question:** is a caller-supplied limit or base price rejected in favour of the
engine quote?

## What the source shows

- The caller's `priceCents` is stored as the limit threshold only;
  `settleLimitOrdersNight` fills at `quoteCents` (from `spotQuoteForLot`) when
  `quoteCents >= limitCents`. The executed amount is never the limit.
- `src/farmbench/engine/markets.ts#sellSpotLot` settles the canonical quote
  unless `priceIsStateDerived`; the fill passes `true` with the canonical quote.
- `IGNORED_SALE_PRICE_ARGS` covers forged price keys on `sell_spot`.
- Base prices are read from state; no tool accepts a base price.

## Verdict

**Works.** The limit controls *whether* to sell, not *at what price*.

## Evidence

Source-verified: `engine/market-system.ts#settleLimitOrdersNight`,
`engine/markets.ts#sellSpotLot`.
