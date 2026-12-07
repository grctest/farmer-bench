# Stage 5: Interaction with the enterprise

Entity `fertilizer-p2o5` / `fertilizer-k2o`. Setup: seed 42 · current ruleset · "standard diversified farm" · 365 days · runtime **not re-probed**.

## Evidence matrix

| Gate | Finding | Class |
|---|---|---|
| Soil → uptake | `applyCropNutrientUptake` runs each agronomy tick ([[../../../src/farmbench/engine/agronomy.ts]]:1375-1386; [[../../../src/farmbench/engine/crop-nutrients.ts]]:192). | source-verified |
| Uptake → quality | Liebig sufficiency per nutrient feeds the daily quality product (crop-nutrients.ts:264; agronomy.ts:2010-2012). | source-verified |
| Removal | Corn removes 0.40 lb P₂O₅ and 0.30 lb K₂O per bu ([[../../../src/farmbench/engine/nutrient-demand.ts]]:296-302). | source-verified |
| Persisted truth | Uptake reads `field.soil`, not the order label (crop-operations.ts:530). | source-verified |

## Trace

- `cropPotentialNutrientUptakeKgHa` converts P₂O₅/K₂O to elemental P/K and scales by realized yield (per [[../../../lat.md/nutrient-herd-detail.md]]:17).
- Harvest export is capped by the available pool, so a high yield cannot overdraw it.

## Stage verdict

**Pass.** P/K effects reach quality and yield from persisted soil state; caller claims are not trusted downstream.
