# Stage 1 — Identity and catalog (`fertilizer-p2o5` / `fertilizer-k2o`)

Persona: seed `1`, `realism_v1`, canonical `standard` opening, 365-day horizon.
**Verdict: fully functional.** All claims below are **source-verified**; no
dispatcher probe was run.

## Evidence matrix

| Gate | Status | Evidence (current symbol) | Class |
|---|---|---|---|
| Exposed (E) | pass | Two catalog rows `fertilizer-p2o5` (60¢/lb P₂O₅) and `fertilizer-k2o` (55¢/lb K₂O), both `category: fertilizer`, `price_index: fertilizer`, `supplier_id: coop_standard`, provenance `low` — `src/farmbench/catalog/data/products/fertilizer.json:17-40`. | source-verified |
| Reachable (R) | pass | `src/farmbench/catalog/products.ts#loadProductCatalog` (211) enumerates `data/products/*.json`, enforces manifest/file parity, then `#parseProductCatalog` (288); `src/farmbench/catalog/loader.ts#buildCatalogBundle` assembles once and calls `#assertProductReferences` (543) for dangling index/supplier ids. | source-verified |
| Executed (X) | pass | `src/farmbench/catalog/products.ts#ProductCatalogSchema` (177) validates `base_price.amount_cents` as positive integer and `unit`/`price_index`/`supplier_id`/`provenance` shapes; `#InputProductSchema` (73) uses `additionalProperties: false`. | source-verified |
| Effective (F) | pass | Catalog price is the authority: `order_input` finds the product by id in `context.catalog.products.products` (`tools/registry/inputs.ts:173-175`) and `placeInputOrder` derives `unitPriceCents` from `product.base_price.amount_cents` plus state-derived shock/standing/macro terms (`engine/input-market.ts:662-813`). Caller-supplied price keys are never read here and are echoed as `ignoredArgs` on the fertilize path (`registry-work-orders.ts:1364-1382, 1909-1912`). | source-verified |
| Observable (O) | pass | `tools/registry/markets.ts#get_input_market` (2023) maps every catalog product through `inputMarketQuote` (2048-2057), publishing stock, ETA, standing and price terms. | source-verified |
| Settled/durable (S) | pass | Ordered lot stores `productId`, integer `quantity`, `unit: 'lb'`, `valueCents` (`engine/input-market.ts:1101-1115`); NAV counts inventory value (`engine/scoring.ts#computeNav` 771-772, `NAV_BUCKET_BASES.inventory = 'basis'` 124). | source-verified |
| Repeatable (P) | pass | Product identity is static catalog data; a second order resolves the same row and price formula. | source-verified |

## Complete trace

| Link | Current reality |
|---|---|
| Public tool/action + exact schema | No catalog "get product" tool; identity is exposed through the `order_input` schema (`tools/registry/inputs.ts#inputActionSchema('order_input')` = `schemaWithExtraArgs(name,'inputs', read-only ignored keys)`, 65 keys in `tools/input-schema-fallbacks.json`) and `get_input_market` (36 declared keys). `product` / `item` / `product_id` are accepted aliases. |
| Registration / availability predicate | `tools/registry/inputs.ts#inputsToolEntries` registers `order_input` at order 51, domain `inputs`, phase `M/A/E`; `tools/registry/markets.ts#marketsToolEntries` registers `get_input_market` at 74, phase `'*'`. Both are spread exactly once into `src/farmbench/tools/registry.ts#TOOL_REGISTRY` (imports at 61, 83; spreads at 197, 169). No placeholder/shadow entry for these names. |
| Handler | `order_input` handler at `tools/registry/inputs.ts:165-486`: catalog lookup (173-175), supplier lookup (179-186), then `placeInputOrder` (395-418). |
| Engine mutation | None for identity itself; catalog load is a pure validated read (`catalog/loader.ts#buildCatalogBundle`). |
| Scheduler/Night caller | Not applicable; catalog assembled at run creation (`catalog/loader.ts#buildCatalogBundle` 476). |
| Persisted state and invariants | Product rows enter `LoadedCatalogBundle.products`; `parseProductCatalog` rejects duplicate ids and dangling links; `assertProductReferences` re-checks them at bundle assembly. |
| Observation / alert | `get_input_market` quote rows include `productId`, `basePriceCents`-derived `unitPriceCents`, `available`, `etaTick`, supplier standing/shock fields. |
| Ledger/NAV settlement | Identity carries no posting; the priced order posts once (stage 2). |
| Exact source symbols | `catalog/products.ts#ProductCatalogSchema`, `#loadProductCatalog`, `#parseProductCatalog`; `catalog/loader.ts#assertProductReferences`; `catalog/schemas.ts#CROP_IDS` (closed crop union used downstream, not the product set); `engine/fertilizer.ts#isFertilizerProductId`. |
| Evidence class | source-verified |

## Entity-specific checks

- `isFertilizerProductId` (`engine/fertilizer.ts:17-21`) narrows exactly
  `fertilizer-n | fertilizer-p2o5 | fertilizer-k2o`; `createFertilizerWorkOrder`
  additionally requires `product.category === 'fertilizer'` and
  `base_price.unit === 'lb'` (`registry-work-orders.ts:1400-1414`), so a caller
  cannot present a look-alike SKU with an invented nutrient analysis.
- P₂O₅ and K₂O are converted to elemental P/K only at application
  (`soil.ts#p2o5KgHaToElementalPKgHa` 0.4364; `#k2oKgHaToElementalKKgHa` 0.8302),
  not at catalog load — the catalog price basis stays P₂O₅/K₂O lb.
- `lat.md/catalog-domains.md` describes the same two-gate contract (shape
  validation + bundle cross-reference); current source matches it.

## Findings

None in this stage. (PK-9 concerns the application tool's schema, not catalog
identity.)