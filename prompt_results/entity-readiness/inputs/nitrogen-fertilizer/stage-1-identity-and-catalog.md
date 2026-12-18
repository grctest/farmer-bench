# Stage 1 — Identity and catalog (`fertilizer-n`)

Persona: seed `1` (declared), `realism_v1`, canonical `standard` opening,
365-day horizon. Runtime not re-probed. Evidence class for every claim below:
**source-verified**.

**Stage result: fully functional.**

## Evidence matrix

| Gate | Status | Evidence (exact symbol) | Class |
|---|---|---|---|
| E Exposed | pass | `fertilizer.json#fertilizer-n` is one of 3 validated fertilizer rows; `ProductCatalogSchema` (#177), `parseProductCatalog` (#288) reject duplicate ids and dangling supplier/price-index refs; caller price keys are filtered by `REJECTED_PRICE_ARG_KEYS` | source-verified |
| R Reachable | pass | `loadProductCatalog` (#211) assembles the bundle used by run creation; `order_input` and `fertilise_field` are phase `M/A/E` with no domain prerequisite | source-verified |
| X Executed | pass | `engine/fertilizer.ts#isFertilizerProductId` (#17) and `#isNitrogenFertilizerProductId` (#24) are live; `createFertilizerWorkOrder` requires `category==='fertilizer' && base_price.unit==='lb' && isFertilizerProductId` (registry-work-orders.ts:1400-1414) | source-verified |
| F Effective | pass | `#fertilizerNutrientApplication` (#50-85) converts a positive rate + treated fraction into `nitrogenKgHa` scaled by retention; catalog price, not caller price, drives cost | source-verified |
| O Observable | pass | `get_input_market` (markets.ts:2023) quotes catalog-derived price; `get_inventory` (observe.ts:421) shows units; provenance `low` is disclosed in the row | source-verified |
| S Settled | pass | Purchase posts balanced ledger and inventory NAV bucket (`scoring.ts#computeNav` inventory sum at :771) | source-verified |
| P Repeatable | pass | Catalog read is pure and immutable after load; no caller-supplied identity can invent a nutrient analysis | source-verified |

## Complete trace

- **Public tool/action + schema:** `order_input` (`tools/registry/inputs.ts:158`,
  `inputActionSchema('order_input')`) and `fertilise_field`
  (`tools/registry/field-work.ts:586-604`, action `fertilize`, phase `M/A/E`,
  `schemaWithExtraArgs('fertilise_field','field_work',ZONE_SCOPE_PROPERTIES)`).
- **Registration / availability:** single `fertilise_field` entry at fractional
  order 16 in `TOOL_REGISTRY` (registry.ts:844); uniqueness asserted by
  `TOOL_BY_NAME` (registry.ts:908-917). `availableToolsForState`
  (registry.ts:1054-1088) applies phase, `available`, `prerequisite`, livestock
  gates; `fertilise_field` has none of the gating predicates, so it is visible in
  M/A/E. Required alternatives at registry.ts:506-510
  (`field_id|fieldId`, `product_id|productId`, `rate_lb_ac|rateLbPerAc`).
- **Handler:** `createFertilizerWorkOrder` (registry-work-orders.ts:1358-1948)
  resolves the product against `context.catalog.products.products` (:1390),
  refuses unknown/invalid products, then builds a `fertilize_soil` work order.
- **Engine mutation:** identity is only read; no state mutation in this stage.
- **Scheduler/Night caller:** n/a (identity stage).
- **Persisted state / invariants:** catalog is treated as immutable by run
  creation (lat.md/catalog-domains.md#Schema and validation).
- **Observation / alert:** `get_input_market` quote decomposition
  (`engine/input-market.ts#macroCouplingReadout`, `#supplierQuotedUnitPriceCents`).
- **Ledger / NAV settlement:** deferred to stage 2.
- **Exact source symbols:** as tabled above.

## Notes

- Caller-supplied `priceCents`/`price_per_lb`/`salePriceCents`/`costCents`/
  `grossCents` are collected and echoed in `ignoredArgs` by the purchase/apply
  handlers (registry-work-orders.ts:1365-1382, inputs.ts REJECTED_PRICE_ARG_KEYS).
  A caller-supplied price **cannot** set cost — verified.
- `CROP_IDS` (catalog/schemas.ts:44) includes `corn`, so the scoped crop is
  catalog-backed. Field `nitrogen_reference_lb_ac: 148` matches the guardrail.
- Prior-report claims about identity are historical leads only; the current
  catalog row and validators were re-derived directly from source.
