# Stage 6 — Product sale

Question: call `sellLivestockProduct`; is the engine-derived milk quote used and are caller
prices rejected?

## Evidence matrix

| Item | Symbol | Evidence | Class |
|---|---|---|---|
| Handler | `registry-livestock-sales.ts#sellLivestockProduct` (401) | Sells a livestock product and posts inventory/revenue. | source-verified |
| Tool route | `market-channels.ts:924` invokes it from the livestock-product channel | Direct/owned channels reuse the same path. | source-verified |
| Caller price rejection | `registry-livestock-sales.ts:435-447` | Any `PRODUCT_PRICE_ARGS` key returns `INVALID_SALE` "product price is catalog-controlled". | source-verified |
| Quality args ignored | `registry-livestock-sales.ts:411-433` | `grade`, `scc`, `honeyGrade`, `eggPremium`, `milkFatPct` etc. are echoed as ignored. | source-verified |
| Quote | `product.base_price.amount_cents` priced in `baseRevenueCents` (1102-1109) | Catalog price, not a caller value. | source-verified |

## Trace

The sale prices from the catalog plus state-derived multipliers (welfare, honey, shell, housing,
milk settlement, spoilage). A caller cannot pass a price; a caller quality label is ignored and
reported. Milk-specific quality is read from the collected lot or the herd, never the arguments.

## Verdict: Functional
