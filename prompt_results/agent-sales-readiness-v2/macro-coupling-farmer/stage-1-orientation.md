# Stage 1 — Orientation — macro-coupling farmer

**Status: WORKS for co-visibility; calibration baseline is not disclosed.**

## What works
- `get_input_market` (`tools/registry/markets.ts:1453-1501`) calls `inputMarketQuote` per product with `commodityMovePct` derived from `state.market.pricesCents['corn']` vs `priceProfiles['corn'].basePriceCents`, and returns `commodityMovePct`, `unitPriceCents`, `priceMultiplier`, `shockIds` beside the active shocks. The agent can see commodity moves and input quotes together. (**source-verified**)
- `get_futures_curve` (`tools/registry/quotes.ts:147-210`) and spot quote tools expose the engine close used as the reference. (**source-verified**)
- Design anchor: `lat.md/enterprise-economics.md` (macro price coupling moves input quotes and margins).

## Broken / missing
- The calibrated FSA baseline (`FSA_CALIBRATED_REFERENCE_CENTS.corn = 442`) is not shown beside the quote; the coupling uses the market profile base (500 fallback / catalog base). The agent cannot tell which baseline an adjustment is measured from. (**source-verified**)
- `priceShockEvents` is reported as a flag but the read quote omits the seeded 20%/25% supplier re-quote (stage 6). (**source-verified**)

## Fix
- Include `commodityReferenceBaseCents`, `commodityMovePct`, `betaCommodity`, `betaEnergy` and the applied baseline source in each quote.

## Evidence
- `tools/registry/markets.ts#get_input_market` → `tools/registry/market-input-quote.ts#inputMarketQuote` → `engine/input-market.ts#commodityReferenceMovePct`, `#macroAdjustedUnitPriceCents`.
