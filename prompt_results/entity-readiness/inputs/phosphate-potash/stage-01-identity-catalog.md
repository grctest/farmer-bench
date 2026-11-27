# Stage 1 — Identity and catalog — `fertilizer-p2o5 / fertilizer-k2o`

Both P and K products are validated catalog inputs with state-derived price/units, and `isFertilizerProductId`/`fertilizerNutrientApplication` are live for each nutrient basis.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| `fertilizer-p2o5` (60¢/lb) and `fertilizer-k2o` (55¢/lb) are catalog products | source-verified | PASS | src/farmbench/catalog/data/products/fertilizer.json:17-40 |
| `ProductCatalogSchema`/`loadProductCatalog` validate and load products | source-verified | PASS | src/farmbench/catalog/products.ts#ProductCatalogSchema:177, #loadProductCatalog:211 |
| `isFertilizerProductId` covers both ids; live callers | source-verified | PASS | src/farmbench/engine/fertilizer.ts:6-20; registry-work-orders.ts:855; invariants.ts:717 |
| `fertilizerNutrientApplication` maps P₂O₅→P and K₂O→K with validated rate | source-verified | PASS | src/farmbench/engine/fertilizer.ts:59-66 |
| Price/provenance catalog-derived, not caller-supplied | source-verified | PASS | src/farmbench/engine/input-market.ts:637-712 |
| One `fertilise_field` tool serves all three nutrient-basis products | source-verified | PASS | src/farmbench/tools/registry/field-work.ts:364 |

## Full trace

- **Public tool/action + exact schema.** `fertilise_field` (field_work, `fertilize`, M/A/E) requires field/product/rate alternatives (`registry.ts#REQUIRED_TOOL_ARGS:284-288`); `order_input` buys by catalog `product` id.
- **Registration/availability.** `TOOL_REGISTRY:401`, `TOOL_BY_NAME:453` (uniqueness), `providerVisibleTools:541`, `exportToolSchemas:607`, `availableToolsForState:519`.
- **Handler.** `invokeTool` (`dispatcher.ts:805`, `#invokeToolCore:888`) → validate (`:1191`) → normalize (`:1409`) → `createFertilizerWorkOrder` (`registry-work-orders.ts:829`).
- **Engine mutation.** `crop-operations.ts#applyFertilizerWorkOrder:191` calls `fertilizerNutrientApplication` (P/K branches) then `applyNutrients`.
- **Scheduler/Night caller.** `runTick:80` → `standardSystemNames:144` (scheduler before agronomy) → `crop-completion.ts#applyCropWorkOrderCompletion:2361`.
- **Persisted state/invariants.** `field.soil.phosphorusKgHa`/`potassiumKgHa`, inventory, ledger; `invariants.ts#assertStateInvariants:98`, :715-730 validates fertilizer effectData.
- **Observation/alert.** `get_inventory`, `get_fertilizer_applications`, `get_input_market`.
- **Ledger/NAV.** Catalog price × macro/shock/bulk in `placeInputOrder:637-712`; crop value from soil via `crop-nutrients.ts`.
- **Exact source symbols.** `fertilizer.ts:6-66`; `products.ts:177,211`; `registry-work-orders.ts:829`; `soil.ts:636`.
- **Evidence class.** Source-verified; runtime not re-probed.

## Gate notes

Exposed PASS. Reachable PASS. Executed PASS. Effective PASS. Observable PARTIAL. Settled/durable PASS. Repeatable PASS (structural).

## Stage verdict

**Partially functional** — catalog identity and authority live; runtime/profit unproven.
