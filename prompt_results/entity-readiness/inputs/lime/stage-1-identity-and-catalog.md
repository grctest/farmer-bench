# Stage 1: Identity and catalog

Entity `lime`. Setup: seed 42 · current ruleset (`realism_v1`) · "standard diversified farm" · 365 days · runtime **not re-probed**.

## Evidence matrix

| Gate | Finding | Class |
|---|---|---|
| Exposed | `lime` is a catalog product: category `soil_amendment`, `base_price { amount_cents: 3500, unit: 't' }`, `price_index: null`, `supplier_id: coop_standard`, provenance `13 §3 … confidence low`, with the note "The source writes t; its intended ton conversion is unresolved." (`src/farmbench/catalog/data/products/soil_amendment.json:4-19`). | source-verified |
| Premise | The prompt's "only catalog soil amendment" premise is stale: the same file lists compost, biochar, mycorrhizal inoculant and seed treatment (`soil_amendment.json:20-56`). Lime is the only product priced per `t`. | source-verified |
| Validated | `parseProductCatalog` validates the manifest against `ProductCatalogSchema` through the shared Ajv instance (`src/farmbench/catalog/products.ts#ProductCatalogSchema`, `#parseProductCatalog`); bundle assembly rejects dangling supplier/index ids (`src/farmbench/catalog/loader.ts#buildCatalogBundle`). | source-verified |
| Reachable | `order_input` (`src/farmbench/tools/registry/inputs.ts:158-165`) and `apply_lime` (`src/farmbench/tools/registry/field-work.ts:604-624`) are registered phase `M/A/E`; no product-specific hidden availability gate (`src/farmbench/tools/registry.ts#availableToolsForState`). | source-verified |
| Executed | The lime order handler requires a `soil_amendment` product priced per ton and defaults the product id to `lime` (`src/farmbench/tools/registry-work-order-lime.ts:41-59`). | source-verified |
| Effective | `applyLime` moves pH toward 6.8 by `min(1, tonsPerAcre/2)` and caps at 8.5 (`src/farmbench/engine/soil.ts:715-731`); `phQualityFactor` prices the result (`:733-744`). | source-verified |
| Caller price | Price authority is the catalog plus state multipliers in `placeInputOrder` (`src/farmbench/engine/input-market.ts:661, 751-831`); lime has no `price_index`, so no macro coupling applies. | source-verified |

## Trace

- Public tools/schemas: `order_input` (`src/farmbench/tools/registry/inputs.ts:158-164`); `apply_lime` (`src/farmbench/tools/registry/field-work.ts:604-624`, rate schema `exclusiveMinimum: 0, maximum: 10`).
- Handler: `createLimeWorkOrder` (`src/farmbench/tools/registry-work-order-lime.ts:30`).
- Engine mutation: at completion `applyLimeWorkOrder` → `applyLime` (`src/farmbench/engine/crop-operations.ts:691-801`).
- Persisted state: `{ kind: 'lime_soil', tonsPerAcre, hopperLoads, spreaderId, incorporationPlanned }` (`src/farmbench/tools/registry-work-order-lime.ts:180-191`), checked by `assertStateInvariants` (`src/farmbench/engine/state/invariants.ts:924-935`).
- Observation: lime status and staleness in field status (`src/farmbench/engine/observe-views.ts:2589-2593, 3029-3032`); `get_nutrient_status` publishes `limeStatus` (`src/farmbench/tools/registry/observability.ts:2643-2647`).

## Findings

None at this stage. Identity is catalog-backed and the caller cannot set the price. The stale "only amendment" premise is recorded above as a premise correction, not a code defect.

## Stage verdict

**Pass.**
