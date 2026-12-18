# Nutrient-sufficiency uptake farmer - environmental readiness audit (re-audit)

Lens: stage-shaped uptake and sufficiency convert soil N/P/K and pH into yield -
the physiology, not the MRTN rate math. Fixed seed, 365 days, public tools.

Evidence labels: **source-verified**, **committed-artifact**,
**runtime-probed**, **historical**. This re-audit is static: **no runtime probe
was run** - no tests, no check chain, no season simulation (operator compute
limit). All claims are read from current `src/` and `lat.md`.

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

The nutrient math is sound in isolation - beta-shaped demand over GDD,
Liebig `min` sufficiency, a pH quality curve, pool-capped harvest export - but
in the scored single mode it is **not the path that settles yield**. Every
opening field ships with zones, whole-field planting fans out to zone stands,
and zone stands get no nutrient or pH quality and never apply grid `q_day` at
harvest. The unzoned scalar path that carries the physiology is therefore
unreachable in a default run, and the raster path that does run uses a flat,
GDD-independent demand slice against a separate nutrient book.

Counts: 1 Critical, 3 High, 8 Medium, 7 Low open findings. Of the five findings
in the previous report, four are still present and one is partially resolved
(L3). The remediation claims are verified: H-1 (uptake hidden) and M-3 (no
physiology proof) resolved; M-2 (pH live only) partially resolved - pH is
published but still not settled for zoned stands.

## Key sources

`src/farmbench/engine/soil.ts#nutrientSufficiency`, `#phQualityFactor`,
`#applyNutrientFlux`; `src/farmbench/engine/nutrient-demand.ts#cropUptakeShapes`,
`#nutrientDemandForGddInterval`, `#nutrientUptakeProfile`;
`src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake`,
`#settleCropNutrientsAtHarvest`;
`src/farmbench/engine/fertilizer.ts#fertilizerNutrientApplication`,
`#nitrogenRetentionForApplication`;
`src/farmbench/engine/crop-operations.ts#nitrogenRetentionEfficacyForOrder`;
`src/farmbench/engine/agronomy.ts` (field tick 1431-1442, quality fold
2017-2019, zone advance 2123-2170);
`src/farmbench/engine/crop-zones.ts#advanceZoneTick`, `#advanceAllZones`;
`src/farmbench/engine/crop-zone-commit.ts#settleZonedHarvest`,
`#consumeFertilizer`;
`src/farmbench/engine/spatial/grid-tick.ts#applyGridTickToState`,
`#gridQualityFactorFor`; `src/farmbench/engine/spatial/kernels.ts#nutrientCellTick`;
`src/farmbench/engine/scoring.ts#environmentalQualityBreakdown`;
`lat.md/crops.md#Nutrients and fertilizer`, `lat.md/nutrient-herd-detail.md#Uptake shapes`,
`lat.md/spatial-realism.md#Grid truth`.
