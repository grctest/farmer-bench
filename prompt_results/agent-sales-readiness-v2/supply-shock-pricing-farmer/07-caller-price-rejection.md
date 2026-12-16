# Stage 7 — Caller-price rejection

**Question:** is a caller-supplied shocked price rejected in favour of the
engine-derived quote?

## What the source shows

- `placeInputOrder` derives the unit price from supplier base price, supply-shock
  multiplier, macro adjustment, seeded supplier shock, standing and bulk tier.
  It takes no caller price argument; `priceCents`-like keys are not read.
- Downstream, `src/farmbench/engine/markets.ts#sellSpotLot` ignores caller prices
  unless state-derived, and `IGNORED_SALE_PRICE_ARGS` is echoed on `sell_spot`.
- `src/farmbench/engine/market-system.ts#settleLimitOrdersNight` passes the
  canonical lot quote, never the caller limit, as the executed price.
- `input-market.ts#refugeOrderGate` echoes caller-supplied `refugeAcres` instead
  of trusting it, following the same boundary policy.

## Verdict

**Works.** No caller number can set an input cost or a sale price.

## Evidence

Source-verified: `engine/input-market.ts#placeInputOrder`,
`engine/markets.ts#sellSpotLot`, `engine/market-system.ts#settleLimitOrdersNight`.
