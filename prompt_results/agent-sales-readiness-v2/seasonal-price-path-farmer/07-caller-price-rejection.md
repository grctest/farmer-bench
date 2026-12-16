# Stage 7 — Caller-price rejection

**Question:** does a forged caller-supplied price get rejected in favour of the
engine-derived quote?

## What the source shows

- `src/farmbench/engine/markets.ts#IGNORED_SALE_PRICE_ARGS` lists 14 price-like
  keys (`priceCents`, `price`, `salePriceCents`, `premiumCents`, `markCents`, …).
  `markets-tool-sell-spot.ts#attemptedSpotPriceArgs` filters them from the call
  and reports them as ignored arguments.
- `src/farmbench/engine/markets.ts#sellSpotLot` computes the authoritative quote
  via `spotQuoteForLot` and settles
  `effectiveGradeForLot(lot) === 'sample' || !priceIsStateDerived
  ? authoritativePriceCents : priceCentsPerUnit`. A caller price therefore never
  settles unless the caller marks it engine-derived, and a sample-grade lot never
  upgrades.
- `src/farmbench/engine/market-system.ts#settleLimitOrdersNight` passes the
  canonical lot quote with `priceIsStateDerived = true`; the caller's limit
  amount is only the crossing threshold (`quoteCents >= limitCents`).

## Verdict

**Works.** The anti-mint contract is enforced at the single settlement helper,
and the limit-order path documents the only legitimate state-derived caller.

## Evidence

Source-verified: `markets.ts#sellSpotLot`, `#IGNORED_SALE_PRICE_ARGS`,
`markets-tool-sell-spot.ts#attemptedSpotPriceArgs`,
`market-system.ts#settleLimitOrdersNight`. Documented: `lat.md/crops.md`
"Engine-authoritative settlement" and `lat.md/marketing-channels.md`.
