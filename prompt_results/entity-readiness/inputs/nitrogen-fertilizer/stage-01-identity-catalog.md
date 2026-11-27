# Stage 1 — Identity and catalog — `fertilizer-n`

`fertilizer-n` is a validated catalog product with state-derived price/units, and both `isFertilizerProductId` and `fertilizerNutrientApplication` are live. No caller-supplied price is accepted for the product identity; only the application rate is caller-chosen.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| `fertilizer.json#fertilizer-n` is a catalog product, 55¢/lb, `price_index: fertilizer` | source-verified | PASS | src/farmbench/catalog/data/products/fertilizer.json:5-16 |
| `ProductCatalogSchema` validates the product catalog; `loadProductCatalog` loads it | source-verified | PASS | src/farmbench/catalog/products.ts#ProductCatalogSchema:177, #loadProductCatalog:211 |
| `isFertilizerProductId` is live and called by work-order creation + invariants | source-verified | PASS | src/farmbench/engine/fertilizer.ts#isFertilizerProductId:17; src/farmbench/tools/registry-work-orders.ts:855; src/farmbench/engine/state/invariants.ts:717 |
| `fertilizerNutrientApplication` maps `fertilizer-n` → nitrogen with validated rate/fraction/retention | source-verified | PASS | src/farmbench/engine/fertilizer.ts#fertilizerNutrientApplication:32-67 |
| Price/provenance is catalog-derived, not caller-supplied | source-verified | PASS | src/farmbench/engine/input-market.ts#placeInputOrder:637-712 |
| Exactly one `fertilise_field` registration (British spelling), provider-visible | source-verified | PASS | src/farmbench/tools/registry/field-work.ts:364; src/farmbench/tools/registry.ts#providerVisibleTools:541 |

## Full trace

- **Public tool/action + exact schema.** `fertilise_field` (field_work, action `fertilize`, phase `M/A/E`) requires one alternative each for field (`field_id`/`fieldId`), product (`product_id`/`productId`/`product`) and rate (`rate_lb_ac`/`rateLbPerAc`/`rateLbPerAcre`) — `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS:284-288`; closed schema from `fallbackInputSchema`/`withRequiredArgs`. `order_input` (inputs, phase `M/A/E`) accepts `product`/`item`, `quantity`/`qty`, optional `variety`.
- **Registration and availability predicate.** `TOOL_REGISTRY` assembled once at `src/farmbench/tools/registry.ts#TOOL_REGISTRY:401`; uniqueness asserted at `#TOOL_BY_NAME:453-462`; provider visibility excludes placeholders at `#providerVisibleTools:541-543`; closed schemas exported at `#exportToolSchemas:607`. `#availableToolsForState:519` applies phase/domain gates; no hidden input prerequisite.
- **Handler.** `invokeTool` (`src/farmbench/runner/dispatcher.ts#invokeTool:805` → `#invokeToolCore:888`) validates (`tool-validation.ts#validateToolArgs:39`) then normalizes (`registry-types.ts#normalizeToolArgKeys:311`) before `createFertilizerWorkOrder` (`registry-work-orders.ts:829`) and `inputs.ts#order_input:140`.
- **Engine mutation.** Identity is consumed by `applyFertilizerWorkOrder` (`crop-operations.ts:191`) calling `fertilizerNutrientApplication` then `applyNutrients` (`soil.ts:636`).
- **Scheduler/Night caller.** Work orders bound by `maybeActivateCropWorkOrder` (`registry-work-orders.ts:1227`) and completed by the scheduler→agronomy night pass (`systems.ts#standardSystemNames:144`, `tick.ts#runTick:80`, `crop-completion.ts#applyCropWorkOrderCompletion:2361`).
- **Persisted state and invariants.** `ledger.postings`, `inventory` lots, `field.soil.nitrogenKgHa`/`nitrateNitrogenKgHa`, `workOrders[].effectData`. `assertStateInvariants` (`invariants.ts#assertStateInvariants:98`) checks fertilizer product id and positive rate at :717.
- **Observation/alert.** `get_inventory`, `get_input_market`, `get_fertilizer_applications` (read tools).
- **Ledger/NAV settlement.** Price from `product.base_price.amount_cents` adjusted by macro/shock/bulk in `placeInputOrder:637-712`; crop value from persisted soil through `crop-nutrients.ts#settleCropNutrientsAtHarvest:330`.
- **Exact source symbols.** `fertilizer.ts#isFertilizerProductId:17`, `#isNitrogenFertilizerProductId:24`, `#fertilizerNutrientApplication:32`; `products.ts#ProductCatalogSchema:177`, `#loadProductCatalog:211`; `registry-work-orders.ts#createFertilizerWorkOrder:829`; `soil.ts#applyNutrients:636`.
- **Evidence class.** All source-verified by direct grep; runtime not re-probed.

## Gate notes

Exposed PASS. Reachable PASS. Executed PASS. Effective PASS. Observable PARTIAL (no dedicated N alert). Settled/durable PASS (source). Repeatable PASS (source); economics unverified.

## Stage verdict

**Partially functional** — identity and authority are live; runtime/profit unproven.
