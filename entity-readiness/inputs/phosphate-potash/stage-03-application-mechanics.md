# Stage 3 — Application mechanics — `fertilizer-p2o5 / fertilizer-k2o`

`fertilise_field` completion converts P₂O₅/K₂O rates to elemental P/K via `fertilizerNutrientApplication` and calls `applyNutrients`, mutating real soil phosphorus and potassium pools. Unlike N, P/K do not get split-N efficacy, retention factors or acidification.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| Work order validates fertilizer category + lb unit + `isFertilizerProductId` | source-verified | PASS | src/farmbench/tools/registry-work-orders.ts:841-866 |
| Inventory reservation across open orders | source-verified | PASS | src/farmbench/tools/registry-work-orders.ts:1157-1183 |
| `fertilizerNutrientApplication` P/K branches use elemental conversion | source-verified | PASS | src/farmbench/engine/fertilizer.ts:59-66; src/farmbench/engine/soil.ts#p2o5KgHaToElementalPKgHa:780, #k2oKgHaToElementalKKgHa:785 |
| `applyNutrients` writes P/K pools via `applyNutrientFlux` | source-verified | PASS | src/farmbench/engine/soil.ts:636-645, 697-738 |
| Inventory consumption and ledger posting at completion | source-verified | PASS | src/farmbench/engine/crop-operations.ts:284-299, 483 |

## Full trace

- **Public tool/action + exact schema.** `fertilise_field` with required field/product/rate; optional `growthStageAtApplication`, `incorporationPlanned`, machine/operator, zones.
- **Registration/availability.** As stage 1; field_work, M/A/E, single provider-visible entry.
- **Handler.** `createFertilizerWorkOrder:829` → inventory check → `maybeActivateCropWorkOrder:1928`; proposed orders without machine/operator remain activatable.
- **Engine mutation.** `applyFertilizerWorkOrder:191`: `baseApplication = fertilizerNutrientApplication(productId, rate, order.acres/field.acres)`, then `applyNutrients(field.soil, baseApplication)` (no N efficacy multiplier for P/K).
- **Scheduler/Night caller.** `runTick:80`, `systems.ts:144`, completion at `crop-completion.ts:2361`.
- **Persisted state/invariants.** `field.soil.phosphorusKgHa`/`potassiumKgHa`; invariants at `invariants.ts:715-730`.
- **Observation/alert.** `get_fertilizer_applications`, `get_field_status`.
- **Ledger/NAV.** `consumeFertilizerInventory:484` preserves book value; crop value from persisted soil.
- **Exact source symbols.** `fertilizer.ts:32`; `soil.ts#applyNutrients:636`, `#p2o5KgHaToElementalPKgHa:780`, `#k2oKgHaToElementalKKgHa:785`; `crop-operations.ts:259-274`.
- **Evidence class.** Source-verified.

## Gate notes

Exposed PASS. Reachable PASS. Executed PASS. Effective PASS (real soil P/K mutation). Observable PARTIAL. Settled/durable PASS. Repeatable PASS.

## Stage verdict

**Partially functional** — P/K soil mutation source-verified; runtime not probed.
