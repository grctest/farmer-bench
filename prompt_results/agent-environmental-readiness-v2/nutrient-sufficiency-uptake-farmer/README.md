# Nutrient-sufficiency uptake farmer - environmental readiness audit

Lens: stage-shaped uptake and sufficiency convert soil N/P/K and pH into yield -
the physiology, not the MRTN rate math. Fixed seed, 365 days, public tools.

Evidence labels: **source-verified**, **committed-artifact**,
**runtime-probed**, **historical**. No full-season run or provider was executed.

## Documents

| Stage | Document |
|---|---|
| 1 | [01-pool-ph-orientation.md](01-pool-ph-orientation.md) |
| 2 | [02-product-to-nutrient.md](02-product-to-nutrient.md) |
| 3 | [03-beta-uptake.md](03-beta-uptake.md) |
| 4 | [04-sufficiency-ph-limits.md](04-sufficiency-ph-limits.md) |
| 5 | [05-harvest-export-profit.md](05-harvest-export-profit.md) |
| - | [findings-and-fixes.md](findings-and-fixes.md) |

## Verdict

The physiology is live: beta-shaped demand over GDD draws real pools, sufficiency
is a Liebig `min`, pH prices quality, and harvest exports what the stand took.
Two settlement-adjacent defects remain: urea's rain-before-incorporation input
is hard-coded to zero at completion, and the per-cell uptake path creates
mineralized N without an organic-matter debit. No High; one Medium-High, one
Medium, three Low.

## Key sources

`src/farmbench/engine/soil.ts#nutrientSufficiency`, `#phQualityFactor`,
`#applyNutrients`; `src/farmbench/engine/nutrient-demand.ts#cropUptakeShapes`,
`#cumulativeBetaUptake`; `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake`;
`src/farmbench/engine/fertilizer.ts#fertilizerNutrientApplication`,
`#nitrogenRetentionForApplication`; `src/farmbench/engine/yield.ts#yieldPotential`;
`src/farmbench/engine/crop-operations.ts` line 510;
`src/farmbench/engine/spatial-nutrients-spray-health.ts#applyCropNutrientUptakeToCell`;
`lat.md/crops.md#Nutrients and fertilizer`, `lat.md/nutrient-herd-detail.md#Uptake shapes`.
