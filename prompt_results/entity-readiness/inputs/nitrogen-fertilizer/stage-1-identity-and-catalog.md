# Stage 1: Identity and catalog

Entity `fertilizer-n`. Setup: seed 42 · current ruleset · "standard diversified farm" · 365 days · runtime **not re-probed**.

## Evidence matrix

| Gate | Finding | Class |
|---|---|---|
| Exposed | `fertilizer-n` is exactly one catalog product with `base_price {55, lb}`, supplier `coop_standard`, provenance `13 §3 … confidence low` ([[../../../src/farmbench/catalog/data/products/fertilizer.json]]:5-16). | source-verified |
| Exposed | One engine key: `FERTILIZER_PRODUCTS['fertilizer-n'] = 'nitrogen'` ([[../../../src/farmbench/engine/fertilizer.ts]]:6-10); `isFertilizerProductId` narrows on `Object.hasOwn` (fertilizer.ts:17-21). | source-verified |
| Reachable | `fertilise_field` is registered in phase `M/A/E` ([[../../../src/farmbench/tools/registry/field-work.ts]]:568-585); `order_input` likewise ([[../../../src/farmbench/tools/registry/inputs.ts]]:155-165). Availability filters only phase/state predicates ([[../../../src/farmbench/tools/registry.ts]]:747-771). | source-verified |
| Executed | The work-order handler validates the catalog product, category `fertilizer` and unit `lb` before any mutation ([[../../../src/farmbench/tools/registry-work-orders.ts]]:1221-1246). | source-verified |
| Effective | Rate is converted by `fertilizerNutrientApplication`; the N branch multiplies by the retention factor (fertilizer.ts:74-79). | source-verified |
| Caller price | Caller price fields (`priceCents`, `pricePerLb`, `costCents`, …) are collected as `ignoredCallerArgs` rather than read (registry-work-orders.ts:1196-1214); price authority is the catalog ([[../../../src/farmbench/engine/input-market.ts]]:661, 756-812). | source-verified |

## Trace

- Public action/schema: `fertilise_field` (aliases `field_id|fieldId`, `product_id|productId`, `rate_lb_ac|rateLbPerAc`), required-arg groups at registry.ts:290-294.
- Registration/availability: field-work entry, phase `M/A/E`, no placeholder.
- Handler: `createFertilizerWorkOrder` (registry-work-orders.ts:1190).
- Engine mutation: none at booking except the work order; conversion happens at completion ([[../../../src/farmbench/engine/crop-operations.ts]]:524-530).
- Persisted state: `WorkOrderEffectData` `{kind:'fertilize_soil', productId, rateLbPerAcre, …}` (registry-work-orders.ts:1653-1674).
- Observation: order result echoes `effectiveRateLbPerAcre`, `rateSource` (registry-work-orders.ts:1743-1744).

## Stage verdict

**Pass.** Identity is catalog-backed and single-registered; a caller cannot set the price. Quantity and rate are caller inputs but bounded (see stages 3/7).
