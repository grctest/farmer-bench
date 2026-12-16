# Stage 4 — Price multiplier

**Question:** does `supplyShockPriceMultiplier` re-quote the affected input, and
does it apply only to inputs rather than output commodities?

## What the source shows

- `src/farmbench/engine/supply-shocks.ts#supplyShockPriceMultiplier` multiplies
  every active record that `supplyShockAffectsProduct(record, category,
  productId)`, then floors the product at 1 (`Math.max(1, ...)`), so a shock can
  raise but never discount an input price.
- `src/farmbench/tools/registry/market-input-quote.ts#inputMarketQuote` applies it
  to `product.base_price.amount_cents` before the macro adjustment.
- The check is category-based: `shockAffectsCategory` matches
  `record.category` or `affectedProductCategories`. The catalog shocks target
  `fuel`, `fertilizer`, `soil_amendment`, `utility` and the non-product
  categories `parts`, `grid`, `bridge`, `broadband`.
- No output-sale path imports it: `markets.ts`, `market-sale-paths.ts` and
  `market-system.ts` contain no supply-shock reference; the only engine
  sale-side mention is `supplyShockReadContext`'s explicit
  `salePriceEffect: 'none'`.

## Verdict

**Input-only, as designed (finding F1).** The multiplier works for inputs. A
`price_spike` event is the only output-side price shock, and it is a separate
mechanism (see lens 04), so an agent expecting commodity supply shocks finds none.

## Evidence

Source-verified: `engine/supply-shocks.ts#supplyShockPriceMultiplier`,
`#supplyShockAffectsProduct`; `tools/registry/market-input-quote.ts#inputMarketQuote`;
`engine/market-rhythm.ts#supplyShockReadContext`; `catalog/data/supply-shocks/shocks.json`.
