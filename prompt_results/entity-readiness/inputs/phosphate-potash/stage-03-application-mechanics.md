# Stage 03 — Application mechanics — fertilizer-p2o5 / fertilizer-k2o

**Verdict: Pass (source-verified).**

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Application mutates persisted soil | source-verified | crop-operations.ts:259-268 (`fertilizerNutrientApplication` -> `applyNutrients`) |
| Nutrient conversion is exact | source-verified | P: `p2o5KgHaToElementalPKgHa(rateKgHa)`; K: `k2oKgHaToElementalKKgHa(rateKgHa)` (fertilizer.ts:62-65) |
| Work order requires delivered inventory | source-verified | crop-operations.ts:483-529 (`consumeFertilizerInventory`, lots in `lb`) |
| Settlement posts expense once from consumed value | source-verified | crop-operations.ts:276-285 |

## Trace

- Work-order creation: `createFertilizerWorkOrder` (registry-work-orders.ts:902-1110) requires catalog product with nutrient basis and a positive rate (caller rate or planned zone prescription), then reserves delivered `lb` lots.
- Completion: `applyFieldOperationCompletion` dispatches fertilize effects to the helper above. `applyNutrients`/`applyLime` write `soil.nitrogenKgHa`/`phosphorusKgHa`/`potassiumKgHa` or `soil.ph` directly; these are persisted field-state fields.
- **Reference basis:** removal roughly 0.40 P2O5 and 0.30 K2O per corn bushel.
- **Stale/caller concern:** The `expiredStock`/`expiryDay` inputs are caller declarations with an `expiredOverride` (registry-work-orders.ts:1036-1065), i.e. the expiry guard is not backed by persisted lot state (F-I1). `rateLbPerAcre` is caller-chosen with no published upper bound (F-I2).

No runtime probe; soil arithmetic is source-derived.
