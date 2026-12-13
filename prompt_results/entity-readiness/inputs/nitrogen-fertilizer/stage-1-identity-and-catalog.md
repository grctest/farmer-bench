# Stage 1: Identity and catalog

Entity `fertilizer-n`. Setup: seed 42 · current ruleset (`realism_v1`) · "standard diversified farm" · 365 days · runtime **not re-probed**.

## Evidence matrix

| Gate | Finding | Class |
|---|---|---|
| Exposed | `fertilizer-n` is exactly one catalog product: `id: fertilizer-n`, category `fertilizer`, `base_price { amount_cents: 55, unit: lb }`, `price_index: fertilizer`, `supplier_id: coop_standard`, provenance `13 §3 … confidence low` (`src/farmbench/catalog/data/products/fertilizer.json:5-16`). | source-verified |
| Exposed | One engine key: `FERTILIZER_PRODUCTS['fertilizer-n'] = 'nitrogen'`; `isFertilizerProductId` narrows with `Object.hasOwn` (`src/farmbench/engine/fertilizer.ts:6-21`). | source-verified |
| Validated | The product manifest is parsed through the shared Ajv instance by `parseProductCatalog` against `ProductCatalogSchema` (`src/farmbench/catalog/products.ts#ProductCatalogSchema`, `#parseProductCatalog`); bundle assembly rejects dangling `price_index`/`supplier_id` references (`src/farmbench/catalog/loader.ts#buildCatalogBundle`). | source-verified |
| Reachable | `order_input` is registered phase `M/A/E` (`src/farmbench/tools/registry/inputs.ts:158-165`); `fertilise_field` is registered phase `M/A/E` at order 16 (`src/farmbench/tools/registry/field-work.ts:585-603`). `availableToolsForState` applies only phase and state predicates (`src/farmbench/tools/registry.ts#availableToolsForState`). | source-verified |
| Executed | The fertilizer order handler resolves the product from the injected catalog and rejects anything that is not category `fertilizer`, unit `lb`, and a known nutrient-basis id before mutating (`src/farmbench/tools/registry-work-orders.ts:1221-1246`). | source-verified |
| Effective | The nutrient conversion is `fertilizerNutrientApplication`, whose N branch returns `{ nitrogenKgHa: rateKgHa * nitrogenRetentionFactor }` (`src/farmbench/engine/fertilizer.ts:50-85`). | source-verified |
| Caller price | Caller price keys (`priceCents`, `pricePerLb`, `salePriceCents`, `costCents`, `grossCents`, …) are collected into `ignoredCallerArgs` and never read (`src/farmbench/tools/registry-work-orders.ts:1196-1214`); purchase price comes from the catalog plus state-derived multipliers (`src/farmbench/engine/input-market.ts:661,756-812`). | source-verified |

## Trace

- Public action/schema: `fertilise_field` (`src/farmbench/tools/registry/field-work.ts:588-601`), schema `schemaWithExtraArgs('fertilise_field', 'field_work', ZONE_SCOPE_PROPERTIES)` (`src/farmbench/tools/registry/schema-extras.ts:20-46`); `order_input` (`src/farmbench/tools/registry/inputs.ts:158-164`).
- Registration/availability: single registry entry each; no placeholder; phase `M/A/E`.
- Handler: `createFertilizerWorkOrder` (`src/farmbench/tools/registry-work-orders.ts:1190`).
- Engine mutation: none at booking beyond the work order; conversion happens at completion in `applyFertilizerWorkOrder` (`src/farmbench/engine/crop-operations.ts:531-582`).
- Persisted state: `WorkOrderEffectData { kind: 'fertilize_soil', productId, rateLbPerAcre, … }` (`src/farmbench/tools/registry-work-orders.ts:1653-1674`), validated by `assertStateInvariants` (`src/farmbench/engine/state/invariants.ts:869-935`).
- Observation: order result echoes `effectiveRateLbPerAcre`, `rateSource`, `plannedRateLbPerAcre`, `actualRateLbPerAcre` (`src/farmbench/tools/registry-work-orders.ts:1743-1765`).

## Findings

None at this stage. Identity is singular, catalog-backed, schema-validated, and a caller cannot set the price.

## Stage verdict

**Pass.**
