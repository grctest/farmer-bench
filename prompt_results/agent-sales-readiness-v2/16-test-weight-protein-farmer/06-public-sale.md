# Stage 6 — Public sale

**Question:** call the spot-sale tool; confirm the engine-derived quality price is
authoritative.

## What the source shows

- `sell_spot` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts`) resolves the lot and calls `src/farmbench/engine/markets.ts#sellSpotLot`.
- `spotQuoteForLot` feeds `settledLotPriceCents` with the lot's persisted test weight, protein, moisture, DON, germination, splits and foreign material via `lotQualityPricingInputs`, plus the market quote and buyer standing.
- `sellSpotLot` settles the authoritative quote for any non-state-derived caller price; `IGNORED_SALE_PRICE_ARGS` is echoed.
- `sample`-grade lots always settle at the engine quote.

## Verdict

**Works.** A caller cannot supply a protein, test weight or price; the persisted lot quality and engine quote settle.

## Evidence

Source-verified: `tools/registry/markets-tool-sell-spot.ts`,
`engine/markets.ts#sellSpotLot`, `#spotQuoteForLot`,
`engine/market-sale-paths.ts#settledLotPriceCents`.
