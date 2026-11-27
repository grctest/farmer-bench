# Stage 01 — Identity and catalog — fertilizer-p2o5 / fertilizer-k2o

**Verdict: Pass (source-verified).**

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| `fertilizer-p2o5 / fertilizer-k2o` is a catalog product | source-verified | `src/farmbench/catalog/data/products/fertilizer.json` |
| Catalog schema validates price/unit | source-verified | catalog/products.ts:177 `ProductCatalogSchema`; catalog/schemas.ts:43 `CROP_IDS` |
| Product id is recognized by the engine | source-verified | fertilizer.ts:6-21 `isFertilizerProductId` |
| Price is state/catalog-derived, not caller-supplied | source-verified | tools/registry/inputs.ts:154-161, 372-399; engine/input-market.ts:584-735 |

## Trace

- **Catalog row:** P2O5 60 cents/lb, K2O 55 cents/lb, unit `lb`, price_index `fertilizer` (fertilizer.json:17-40). Three fertilizer products share the `fertilizer` category; the engine narrows them via `isFertilizerProductId` and the work-order tool requires `category === "fertilizer"` and `base_price.unit === "lb"` (registry-work-orders.ts:917-934).
- **Discovery tool:** `order_input` (inputs.ts:137-180) looks up `product` in `context.catalog.products.products` by `product`/`item` alias; an unknown id returns `UNKNOWN_ID` (:157-159). `get_input_market` (registry/markets.ts:1453+) publishes catalog-priced quotes with live stock and ETAs.
- **Price authority:** `placeInputOrder` (input-market.ts:532+) derives `unitPriceCents` from `product.base_price.amount_cents` modulated by state-derived shocks/supplier standing/macro index (:685-735). No caller price key is accepted.
- **Quantity:** `placeInputOrder` requires a positive safe integer (:548-555).

No caller-forged price or fractional unit is accepted at the order boundary.
