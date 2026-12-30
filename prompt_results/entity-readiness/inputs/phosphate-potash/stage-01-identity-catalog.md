# Stage 1 — Identity and catalog

## Scope

Confirm `fertilizer-p2o5` and `fertilizer-k2o` are validated catalog products with state-derived price, units and provenance, and that no caller-supplied price is used as the economic authority.

## Fixed context

Seed `p2o5-k2o-audit-20261229`, `standard` ruleset, default `createRun` opening, 365-day horizon. No dispatcher probe was run.

## Evidence matrix

| Gate | Public surface / schema | Registration & predicate | Handler | Engine mutation / state | Scheduler / Night | Observation / alert | Ledger / NAV | Evidence |
|---|---|---|---|---|---|---|---|---|
| Exposed | `order_input` (`inputs` domain, `M/A/E`, closed schema from `inputActionSchema`); `get_input_market` (`markets`, phase `*`); `fertilise_field` (`field_work`, `M/A/E`) | `inputsToolEntries` (order 51) + `fieldWorkToolEntries` (order 16) + `marketsToolEntries` (order 74) merged in `TOOL_REGISTRY`; no prerequisite; admitted by `providerVisibleTools` | `order_input` reads only `product`/`quantity` etc.; `get_input_market` maps catalog `products` to quotes | No state mutation for reads; `placeInputOrder` receives the catalog product object, not caller price | `get_input_market` is phase `*`; `order_input` and `fertilise_field` are interactive phases only | Quote includes `productId`, `unit`, `basePriceCents`, `basePriceProvenance`, `unitPriceCents`, `priceIndexId`, `onHand`, `inTransit`, `etaDay`/`etaTick` | None (read) | `source-verified` |
| Reachable | Closed schemas admit `product`/`product_id`, `quantity`/`qty`; `fertilise_field` admits `product_id`/`productId` and `rate_lb_ac`/`rateLbPerAcre` | `availableToolsForState` admits `order_input` and `fertilise_field` in `M/A/E`; no domain prerequisite | `context?.catalog?.products.products.find` resolves the SKU; missing SKU → `UNKNOWN_ID` | — | Phase lock only | `get_input_market` publishes stock/quote before purchase | — | `source-verified` |
| Effective identity | `fertilizer.json` entries carry `category: fertilizer`, `base_price.unit: lb`, `price_index: fertilizer`, `supplier_id: coop_standard`, `provenance` | `ProductCatalogSchema` requires `id`, `name`, `category`, integer `base_price.amount_cents`, `unit`, `price_index`, `supplier_id`, `provenance` (`catalog/products.ts#ProductCatalogSchema`) | `loadProductCatalog` validates every product file against the schema (`catalog/products.ts#loadProductCatalog`) | `isFertilizerProductId` recognizes only `fertilizer-n`, `fertilizer-p2o5`, `fertilizer-k2o` (`engine/fertilizer.ts`) | Catalog loaded per run | `get_input_market` flags `priceIndexId: fertilizer` and exposes provenance | Price is derived from base price × supply-shock multiplier × macro index × supplier standing, minus bulk discount; no caller price | `source-verified` |
| No caller price | `order_input` schema includes read-only price keys (`priceCents`, `price_cents`, `pricePerLb`) via `READ_ONLY_IGNORED_ARG_KEYS`; handler never reads them | N/A | `placeInputOrder` uses only `product.base_price.amount_cents` | `unitPriceCents` is computed in `placeInputOrder` | — | `get_input_market` independent quote | Caller price cannot change cash or ledger | `source-verified` |

## Source trace

1. `src/farmbench/catalog/data/products/fertilizer.json`: three products, including `fertilizer-p2o5` (`Phosphate fertilizer (P₂O₅)`, 60 cents/lb) and `fertilizer-k2o` (`Potash fertilizer (K₂O)`, 55 cents/lb), both `fertilizer`, `price_index: fertilizer`, `supplier_id: coop_standard`, provenance `estimate/low`.
2. `src/farmbench/catalog/products.ts#ProductCatalogSchema` validates `price_indices`, `supplier_policies`, `products`, `unpriced_requirements`, with `additionalProperties: false`; `loadProductCatalog` discovers product category files from the manifest, compares expected category files, and validates the assembled catalog.
3. `src/farmbench/catalog/data/products/manifest.json` includes `fertilizer` in `product_categories`, declares the `fertilizer` price index (commodity beta 0.35, energy beta 0.25), and `coop_standard` offers the `fertilizer` category with `delivery: next_morning`, bulk tiers at 10/25/50 units and no COD or strike flag.
4. `src/farmbench/engine/fertilizer.ts#isFertilizerProductId` is the engine allowlist; `FERTILIZER_PRODUCTS` maps P₂O₅ → phosphorus, K₂O → potassium, and N → nitrogen.
5. `src/farmbench/engine/input-market.ts#macroAdjustedUnitPriceCents` and `placeInputOrder` apply supply-shock, macro-index, supplier-standing and bulk-discount terms to the catalog base. A caller price key is never consulted.

## Status

- Evidence class: `source-verified`
- Runtime probe: not performed
- Outcome: **Functional** for identity, price authority, units and provenance. Minor feedback gap recorded as PK-12 (price-like args accepted silently).

