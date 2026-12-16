# Stage 4 — Buyer quote

**Question:** call `sell_spot`; is the engine-derived quote authoritative and a
caller-supplied price rejected?

## What the source shows

- `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries`
  resolves the lot and calls `sellSpotLot`.
- `src/farmbench/engine/markets.ts#sellSpotLot` settles
  `effectiveGradeForLot(lot) === 'sample' || !priceIsStateDerived
  ? authoritativePriceCents : priceCentsPerUnit`, where the authoritative price
  comes from `spotQuoteForLot` → `settledLotPriceCents` →
  `qualityAdjustedPriceCents`.
- Caller price keys are filtered by `IGNORED_SALE_PRICE_ARGS` and echoed as
  ignored arguments.
- Buyer standing, grade holds, lien and crop-share reservations are checked
  before any cash moves.

## Verdict

**Works.** A caller cannot choose a grade or a price; the engine quote with the
canonical haircut settles.

## Evidence

Source-verified: `tools/registry/markets-tool-sell-spot.ts`,
`engine/markets.ts#sellSpotLot`, `#spotQuoteForLot`.
