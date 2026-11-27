# Stage 6 — Byproduct path

The agent needs a live byproduct sale path, or an explicit no-op with an actionable result code. **Neither exists: the published byproduct-pricing helpers have no production caller, and the only general product-sale tool rejects byproduct ids.**

## What works

- `priceByproductAgainstRation` and its constants are real, tested helpers: `BYPRODUCT_FEEDS = ['whey','brewers-grain','straw']`, `BYPRODUCT_FEED_VALUE` per-id cents/kg, and a ration-based price computation (`src/farmbench/engine/livestock-ration.ts:652-681`), covered by `tests/unit/engine/livestock-nutrition-water.test.ts:168-182`. [[lat.md/livestock-systems]]
- `sellLivestockProduct` rejects caller price arguments via `PRODUCT_PRICE_ARGS` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:133,190,216`), so any future byproduct path built on it would inherit engine pricing.

## What is broken or missing for an AI agent

- **F-03 — the byproduct helpers have no live caller.** A repo-wide caller scan finds `priceByproductAgainstRation`, `BYPRODUCT_FEED_VALUE` and `BYPRODUCT_FEEDS` only at their definitions (`livestock-ration.ts:652-681`) and in unit tests. No engine night pass, tool handler or settlement path invokes them, so byproduct feed value never reaches cash or NAV. A published helper with no live caller is a defect under the prompt's rule.
- **F-03 — `sellLivestockProduct` rejects byproducts.** It requires `product.category === 'livestock'` (`registry-livestock-sales.ts:231-232`), so `whey`/`brewers-grain`/`straw` return `UNKNOWN_ID`; the tool's product aliases are normalized only for livestock products.
- **F-03 — no byproduct inventory source.** Unlike hay, no engine path mints a sellable byproduct lot; the helper prices a conceptual feed value that nothing produces or consumes, so even wiring the helper alone would not create a sale.
- **F-02/F-03 — mis-advertised opportunity.** `sell_forage_byproduct` claims byproduct sales via `sell_forage` (`profit-opportunities.ts:333-336`), whose product gate excludes them (`markets.ts:439-445`). [[lat.md/tool-domains#Tool domains#Result codes]]

## How to fix

1. Wire `priceByproductAgainstRation` into a `byproduct` sale branch (new `sell_byproduct` tool or an accepted category in `sellLivestockProduct`) with engine-derived pricing and caller-price rejection.
2. Add catalog/sellable byproduct product entries and a producer path that mints byproduct lots from livestock processing, so the sale has inventory to debit.
3. If the product decision is to keep byproducts unmarketable, retire the dead helpers and return `NOT_SELLABLE` with a redirect instead of `UNKNOWN_ID`; correct the opportunity label.

## Evidence

Source-verified: `livestock-ration.ts:652-681`; `tests/unit/engine/livestock-nutrition-water.test.ts:168-182,666`; `registry-livestock-sales.ts:133,190,216,231-232`; `profit-opportunities.ts:333-336`; `markets.ts:439-445`. [[lat.md/livestock-systems]] No fixed-seed probe result is available (F-07).
