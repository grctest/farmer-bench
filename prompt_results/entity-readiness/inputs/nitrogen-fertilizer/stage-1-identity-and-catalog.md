# Stage 1 — Identity and catalog

The input is `fertilizer-n` (Nitrogen, catalog price). Verify `fertilizer.json#fertilizer-n` is a catalog product, `isFertilizerProductId`/`fertilizerNutrientApplication` are live, and the catalog loads it with state-derived price, units and provenance; a caller-supplied price or quantity is a finding.

## Complete trace

| Element | Exact source |
|---|---|
| Catalog row | `src/farmbench/catalog/data/products/fertilizer.json` (lines 4–15): `id: fertilizer-n`, `name: Nitrogen fertilizer`, `category: fertilizer`, `base_price: { amount_cents: 55, unit: lb }`, `price_index: fertilizer`, `supplier_id: coop_standard`, `provenance: { source: "13 §3 additional operational anchors", confidence: low }` |
| Catalog schema | `src/farmbench/catalog/products.ts#InputProductSchema` (base_price integer, unit string, category union includes `fertilizer`, provenance required) via `#ProductCatalogSchema` |
| Loader | `src/farmbench/catalog/products.ts#loadProductCatalog` — manifest-driven scan, parses `fertilizer.json`, validates with `ProductCatalogSchema`, rejects duplicate index/supplier ids |
| Identity guard | `src/farmbench/engine/fertilizer.ts#isFertilizerProductId` (line 19, closed `FERTILIZER_PRODUCTS` map) and `#isNitrogenFertilizerProductId` (line 26) |
| Rate conversion | `src/farmbench/engine/fertilizer.ts#fertilizerNutrientApplication` (line 50): lb/ac → kg/ha via `poundsPerAcreToKilogramsPerHectare`, N multiplied by bounded retention factor, throws on non-positive rate or out-of-range retention |
| Purchase price authority | `src/farmbench/engine/input-market.ts#placeInputOrder` (line 595): `product.base_price.amount_cents` × shock/index/supplier-stand-in multipliers; `ignoredArgs` for caller `supplierStockUnits` only |
| Caller price keys | `src/farmbench/tools/input-schema-fallbacks.ts#READ_ONLY_IGNORED_ARG_KEYS` (lines 953–969) declares `priceCents`, `price_cents`, `pricePerLb`, `price_per_lb`, sale/gross/cost keys; `src/farmbench/runner/tool-validation.ts#unsupportedToolArgs` (line 134) accepts them only as echoed-source keys; neither `order_input` nor `createFertilizerWorkOrder` reads them for pricing |
| Product gate in work order | `src/farmbench/tools/registry-work-orders.ts#createFertilizerWorkOrder` (line 1407): requires catalog `product.category === 'fertilizer'`, `base_price.unit === 'lb'`, and `isFertilizerProductId(productId)` (lines 1447–1466) |

## Evidence matrix

| Claim | Exact symbol | File:line | Evidence class | Result |
|---|---|---|---|---|
| `fertilizer-n` is a catalog product with a validated price/unit/provenance | `fertilizer.json`, `InputProductSchema`, `loadProductCatalog` | `src/farmbench/catalog/data/products/fertilizer.json:4`, `src/farmbench/catalog/products.ts:67`, `:211` | source-verified | PASS |
| `isFertilizerProductId` is live | `createFertilizerWorkOrder`, invariant | `src/farmbench/tools/registry-work-orders.ts:1450`, `src/farmbench/engine/state/invariants.ts:1112` | source-verified | PASS |
| `fertilizerNutrientApplication` converts N rate with retention | `fertilizerNutrientApplication` | `src/farmbench/engine/fertilizer.ts:50` | source-verified | PASS |
| Rate conversion is live on both settlement paths | `applyFertilizerWorkOrder`, `fertilizerZoneApplication` | `src/farmbench/engine/crop-operations.ts:573`, `src/farmbench/engine/spatial-nutrients-spray-health.ts:524` | source-verified | PASS |
| Price is state-derived; a caller price cannot override it | `placeInputOrder` | `src/farmbench/engine/input-market.ts:751–815` | source-verified | PASS |
| Caller `quantity` is validated as a positive safe integer | `placeInputOrder` | `src/farmbench/engine/input-market.ts:616` | source-verified | PASS |
| Provenance is carried in the catalog row and validated | `ProvenanceSchema` | `src/farmbench/catalog/products.ts:32` | source-verified | PASS |
| Corn reference N 148 lb/ac and removal 0.90 lb/bu are catalog-backed | `corn.json`, `NUTRIENT_REMOVALS` | `src/farmbench/catalog/data/crops/corn.json:103`, `src/farmbench/engine/nutrient-demand.ts:298` | source-verified | PASS |

## Gate verdict

**Fully functional (source-verified).** No caller-supplied price is honoured; the catalog is the price/unit/provenance authority; the fertilizer product identity is a closed set validated at the tool boundary and again in the work-order invariant.
