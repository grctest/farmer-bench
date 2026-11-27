# Stage 01 — Identity and catalog — lime

**Verdict: Pass (source-verified).**

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| `lime` is a catalog product | source-verified | `src/farmbench/catalog/data/products/soil_amendment.json` |
| Catalog schema validates price/unit | source-verified | catalog/products.ts:177 `ProductCatalogSchema`; catalog/schemas.ts:43 `CROP_IDS` |
| Product id is recognized by the engine | source-verified | soil.ts#applyLime (via work-order effect kind lime_soil) |
| Price is state/catalog-derived, not caller-supplied | source-verified | tools/registry/inputs.ts:154-161, 372-399; engine/input-market.ts:584-735 |

## Trace

- **Catalog row:** 3,500 cents/t, unit `t`, price_index null, supplier `coop_standard`; catalog note says the intended ton conversion is unresolved (soil_amendment.json:5-20). The catalog explicitly notes the ton conversion is unresolved; this is a provenance limitation, not a caller override.
- **Discovery tool:** `order_input` (inputs.ts:137-180) looks up `product` in `context.catalog.products.products` by `product`/`item` alias; an unknown id returns `UNKNOWN_ID` (:157-159). `get_input_market` (registry/markets.ts:1453+) publishes catalog-priced quotes with live stock and ETAs.
- **Price authority:** `placeInputOrder` (input-market.ts:532+) derives `unitPriceCents` from `product.base_price.amount_cents` modulated by state-derived shocks/supplier standing/macro index (:685-735). No caller price key is accepted.
- **Quantity:** `placeInputOrder` requires a positive safe integer (:548-555).

F-L0 records that five soil amendments exist and the `lime` unit is unresolved.
