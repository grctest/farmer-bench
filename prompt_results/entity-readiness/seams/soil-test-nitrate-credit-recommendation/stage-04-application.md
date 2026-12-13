# Stage 4 - Application

The fertiliser order reserves inventory, consumes it once at completion, and
`applyCropNutrientUptake` draws from the credited soil pool.

## Evidence matrix

| Attribute | Value | Evidence |
|---|---|---|
| Order tool | `create_fertilizer_work_order` (via `fertilise_field` / work-order registry) | source-verified `src/farmbench/tools/registry-work-orders.ts:1190-1660` |
| Recommendation | `authoritativeCreditedNRecommendation` for corn on corn, N product | source-verified `registry-work-orders.ts:1476-1499` |
| Rate authority | caller rate accepted with a warning when below the credited rate | source-verified `registry-work-orders.ts:1490-1498` |
| Inventory reservation | reserves against open `fertilize_soil` orders | source-verified `registry-work-orders.ts:1587-1612` |
| Order creation | `createOperationWorkOrder(state, 'fertilize', ..., { kind: 'fertilize_soil', productId, rateLbPerAcre })` | source-verified `registry-work-orders.ts:1655-1670` |
| Completion | `consumeFertilizerInventory` then `applyNutrients(field.soil, baseApplication)` | source-verified `src/farmbench/engine/crop-operations.ts:540-586` |
| Ledger | fertilizer debit / inventory credit at consumed value, once per order | source-verified `crop-operations.ts:586-605` |
| Uptake | `applyCropNutrientUptake` reads `soil.nitrogenKgHa` and returns `nutrientQuality` | source-verified `src/farmbench/engine/crop-nutrients.ts:250-325` (`:300-314`) |
| Agronomy fold | `nutrientQuality * phQualityFactor` into the daily quality product | source-verified `src/farmbench/engine/agronomy.ts:1970-1976`, `src/farmbench/engine/phenology.ts:740-777` |

## Trace

`create_fertilizer_work_order` validates the field/zone, checks the top-dress
cut-off and fall-N gates, reserves inventory and queues a work order with the
`fertilize_soil` effect. Activating/completing the order consumes the product
lot, posts inventory -> fertilizer expense, and applies the nutrient to the
field through `applyNutrients`. That application is exactly the same soil pool
the nitrate settlement tops up, and the same pool `applyCropNutrientUptake`
reads on the next agronomy tick.

## Gates

- Exposed: **pass**.
- Reachable: **pass** - requires product inventory, an eligible field and a
  free operator/machine.
- Executed: **pass** - work order binds machine/operator; consumption and ledger
  post once per order.
- Effective: **pass** - the credited pool is the pool the crop draws from; the
  callers share the authority. Caveat: the recommended rate is advisory - the
  order warns but accepts a different caller rate (`registry-work-orders.ts:1490-1498`),
  which is the documented design (`precision-agronomy.md` Soil testing paragraph).
- Observable: **pass** - warnings and echo fields in the order result.
- Durable: **pass** - normal work-order and ledger persistence.
