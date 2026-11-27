# Stage 2 — Product-to-nutrient conversion

**Verdict: EXPOSED, REACHABLE, FUNCTIONAL.**

- `src/farmbench/engine/fertilizer.ts#fertilizerNutrientApplication:32-67` converts lb/ac to kg/ha and maps `fertilizer-n` → `nitrogenKgHa`, `fertilizer-p2o5` → elemental P via `p2o5KgHaToElementalPKgHa`, `fertilizer-k2o` → elemental K via `k2oKgHaToElementalKKgHa`; it validates product id, positive rate and area fraction `(0,1]`.
- The fertilize work order calls it at `src/farmbench/engine/crop-operations.ts:259-263` with `(productId, rateLbPerAcre, order.acres / field.acres)` and applies the result through `soil.ts#applyNutrients` (`:636-645`), a real pool mutation. Split-N and urea-incorporation efficacy scale the N amount (`:246-273`).
- `fertilise_field` is a registered tool with required args (`src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS:286-290`: field, product, rate) and a schema fallback key.
- **Caveat:** the 4th parameter `nitrogenRetentionFactor` is always left at default 1 here (see [wet-soil N-loss stage 3](../wet-soil-nitrogen-loss-farmer/stage-3-wet-spring-denitrification-and-leaching.md)); conversion is live but wet-spring retention is not applied.

Design intent: `lat.md/crops.md#Nutrients and fertilizer` — "Rate conversion is validated before any pool is touched."
