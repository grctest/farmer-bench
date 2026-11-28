# Stage 4 — Price multiplier — supply-shock-pricing farmer

**Status: WORKS for inputs; CONFIRMED GAP for output commodities.**

## What works
- `supplyShockPriceMultiplier` (`engine/supply-shocks.ts:109-128`) multiplies only active shocks in the product's category, honors `affectedProductIds`, and floors at 1 so a shock can raise but never discount a price. (**source-verified**)
- Two live callers apply it: `tools/registry/market-input-quote.ts#inputMarketQuote` (read quote, `:65-72`) and `engine/input-market.ts#placeInputOrder` path (`:687-694`); machinery fuel pricing (`engine/machinery.ts:1160-1169`) is a third. (**source-verified**)
- Probe: active fertilizer record → multiplier `1.8`. (**runtime-probed**)

## Broken / missing
- The named suspect seam holds: the catalog has no output-commodity category, so no sale price is ever re-quoted by a shock. Probe: `supplyShockPriceMultiplier([fertRecord], 'output_commodity') → 1`. (**source-verified** + **runtime-probed**)
- `shock-grid-outage`, `shock-bridge-closure` and `shock-broadband-loss` carry `price_multiplier: 1` and empty/utility-only product categories, so their shock effect is rationing/logistics, not price. (**source-verified**)

## Fix
- Add an output-commodity shock definition and category, map it to crop ids, and apply the multiplier inside `engine/markets.ts#spotQuoteForLot` so spot, limit and futures sale paths share one authority.
- Keep the flooring/product-filter behavior; extend `catalog/loader.ts` cross-reference checks to the new category.

## Evidence
- File/symbol + caller chain: `engine/supply-shocks.ts#supplyShockPriceMultiplier` → `tools/registry/market-input-quote.ts#inputMarketQuote`, `engine/input-market.ts` order path, `engine/machinery.ts` fuel path.
- Design anchor: `lat.md/events-markets.md#Markets and risks#Supply shocks and competitors`, `lat.md/marketing-channels.md#Input market quote derivation#Product quote`.
