# Stage 7 — Caller-price rejection

**Question:** is a caller-supplied macro-adjusted price rejected in favour of the
engine quote?

## What the source shows

- `placeInputOrder` derives the unit price itself; caller price keys are not
  read.
- `src/farmbench/engine/markets.ts#sellSpotLot` ignores caller prices unless
  `priceIsStateDerived`, with `IGNORED_SALE_PRICE_ARGS` echoed by `sell_spot`.
- `src/farmbench/engine/market-system.ts#settleLimitOrdersNight` executes at the
  canonical quote, not the parked limit.
- `machinery.ts#dieselQuoteCentsPerL` is engine-derived from catalog, shocks and
  macro; no tool takes a diesel price.

## Verdict

**Works.** The macro move itself is not a caller input anywhere; there is no
tool argument that can set or skip it.

## Evidence

Source-verified: `engine/input-market.ts#placeInputOrder`,
`engine/markets.ts#sellSpotLot`, `engine/machinery.ts#dieselQuoteCentsPerL`.
