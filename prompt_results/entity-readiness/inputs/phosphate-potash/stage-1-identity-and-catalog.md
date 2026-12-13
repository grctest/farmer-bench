# Stage 1: Identity and catalog

Entities `fertilizer-p2o5` / `fertilizer-k2o`. Setup: seed 42 · current ruleset (`realism_v1`) · "standard diversified farm" · 365 days · runtime **not re-probed**.

## Evidence matrix

| Gate | Finding | Class |
|---|---|---|
| Exposed | `fertilizer-p2o5`: category `fertilizer`, `base_price {60, lb}`, `price_index: fertilizer`, `supplier_id: coop_standard`, provenance `13 §3 … confidence low` (`src/farmbench/catalog/data/products/fertilizer.json:18-28`). | source-verified |
| Exposed | `fertilizer-k2o`: category `fertilizer`, `base_price {55, lb}`, same index/supplier/provenance (`src/farmbench/catalog/data/products/fertilizer.json:30-41`). | source-verified |
| Exposed | Engine keys `FERTILIZER_PRODUCTS['fertilizer-p2o5'] = 'phosphorus'` and `['fertilizer-k2o'] = 'potassium'`; `isFertilizerProductId` narrows with `Object.hasOwn` (`src/farmbench/engine/fertilizer.ts:6-21`). | source-verified |
| Validated | `parseProductCatalog` validates the manifest against `ProductCatalogSchema` through the shared Ajv instance (`src/farmbench/catalog/products.ts#ProductCatalogSchema`, `#parseProductCatalog`); bundle assembly rejects dangling `price_index`/`supplier_id` (`src/farmbench/catalog/loader.ts#buildCatalogBundle`). | source-verified |
| Reachable | `order_input` (`src/farmbench/tools/registry/inputs.ts:158-165`) and `fertilise_field` (`src/farmbench/tools/registry/field-work.ts:585-603`) are registered phase `M/A/E`; `availableToolsForState` applies no product-specific hidden gate (`src/farmbench/tools/registry.ts#availableToolsForState`). | source-verified |
| Executed | The order handler resolves the product from the catalog and rejects a non-fertilizer, non-`lb` or unknown nutrient-basis id (`src/farmbench/tools/registry-work-orders.ts:1221-1246`). | source-verified |
| Effective | `fertilizerNutrientApplication` converts P₂O₅/K₂O lb/ac to elemental P/K (`src/farmbench/engine/fertilizer.ts:77-84`; `src/farmbench/engine/soil.ts:829-837`). | source-verified |
| Caller price | Caller price keys are echoed in `ignoredArgs`, never read (`src/farmbench/tools/registry-work-orders.ts:1196-1214`); purchase price is catalog × state multipliers (`src/farmbench/engine/input-market.ts:661, 751-831`). | source-verified |

## Trace

- Public tools/schemas: `fertilise_field` (`src/farmbench/tools/registry/field-work.ts:588-601`), `order_input` (`src/farmbench/tools/registry/inputs.ts:158-164`).
- Registration/availability: one entry each, no placeholder, phase `M/A/E`.
- Handler: `createFertilizerWorkOrder` (`src/farmbench/tools/registry-work-orders.ts:1190`).
- Engine mutation: at completion `applyFertilizerWorkOrder` → `applyNutrients` (`src/farmbench/engine/crop-operations.ts:531-582`).
- Persisted state: `{ kind: 'fertilize_soil', productId, rateLbPerAcre, … }` (`src/farmbench/tools/registry-work-orders.ts:1653-1674`), checked by `assertStateInvariants` (`src/farmbench/engine/state/invariants.ts:869-935`).
- Observation: `effectiveRateLbPerAcre`, `rateSource` (`src/farmbench/tools/registry-work-orders.ts:1743-1746`); soil P/K in field status (`src/farmbench/engine/observe-views.ts:2829-2833` region).

## Findings

None at this stage.

## Stage verdict

**Pass.**
