# Stage 5 - Sufficiency

Goal: trace `phQualityFactor` and `nutrientSufficiency` through `createAgronomySystem` into growth and yield, then read `get_nutrient_status` and `get_field_status`; verify pH changes alter persisted soil and production rather than only a recommendation response.

## Fixed setup

Seed `1`, `realism_v1`, canonical opening, 365 days. No probe run: runtime not re-probed.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| pH written by application | `src/farmbench/engine/soil.ts#applyLime` called from `src/farmbench/engine/crop-operations.ts#applyLimeWorkOrder` (`:749-761`) | source-verified |
| pH sufficiency | `soil.ts#phQualityFactor` | source-verified |
| Nutrient sufficiency | `soil.ts#nutrientSufficiency` (Liebig min on N/P/K) | source-verified |
| Agronomy consumer | `src/farmbench/engine/agronomy.ts#createAgronomySystem` folds soil factors into crop quality/growth each tick | source-verified |
| Yield consumer | `src/farmbench/engine/yield.ts#yieldPotential` via the stand's persisted terms at planting and the daily quality product | source-verified |
| Persisted soil | `field.soil.ph` survives the tick and is hashed in state | source-verified |
| Surface vs incorporated | completion credits 30% until incorporated, full after; `field.lime.status` records `pending_incorporation` (`crop-operations.ts:763-790`) | source-verified |
| Readback | `get_nutrient_status`, `get_field_status` | source-verified |
| No double application | one completion per work order consumes tons once and patches soil once | source-verified |

## Trace

`apply_lime` completion -> consumed tons -> `applyLime(soil, rate*treatedShare*(0.3|1))` -> persisted `field.soil.ph` -> next agronomy tick -> `phQualityFactor` x `nutrientSufficiency` -> stand quality -> yield/harvest -> NAV. The recommendation response is a pure read; production changes only through the persisted soil write.

## Verdict

Functional (source-verified).
