# Stage 5: Interaction with the enterprise

Entity `fertilizer-n`. Setup: seed 42 · current ruleset · "standard diversified farm" · 365 days · runtime **not re-probed**.

## Evidence matrix

| Gate | Finding | Class |
|---|---|---|
| Soil → uptake | `applyCropNutrientUptake(amendedSoil, field.cropStand, cropGdd)` runs each agronomy tick ([[../../../src/farmbench/engine/agronomy.ts]]:1375-1386). | source-verified |
| Uptake → quality | `nutrientQuality` is the Liebig/burn result from crop nutrients; it feeds the daily quality product (agronomy.ts:2010-2012; [[../../../src/farmbench/engine/crop-nutrients.ts]]:264). | source-verified |
| Quality → yield | The agronomy quality factors multiply the stand quality used at harvest (agronomy.ts:1750-1771). | source-verified |
| Harvest export | Corn removal is 0.90 lb N/bu ([[../../../src/farmbench/engine/nutrient-demand.ts]]:296-302), drawn from the available pool and capped by it. | source-verified |
| Reference | Corn MRTN band 135-160 lb N/ac after soybean at 148 ([[../../../src/farmbench/engine/nutrient-recommendations.ts]], per [[../../../lat.md/nutrient-herd-detail.md]]:25-27). | source-verified |
| Persisted truth | Uptake reads `field.soil`, not the order's claimed rate; the order only writes the pool at completion (crop-operations.ts:530). | source-verified |

## Trace

- Every N application settles into `field.soil.nitrogenKgHa`/`nitrateNitrogenKgHa` ([[../../../src/farmbench/engine/soil.ts]]:683-692).
- The per-tick demand curve (`cumulativeBetaUptake`) limits how much of the pool is drawn at each GDD fraction, so an early single pass cannot satisfy late demand (see [[../../../lat.md/nutrient-herd-detail.md]]:15-19).
- Harvest removes N at the catalog removal rate and cannot overdraw the pool.

## Stage verdict

**Pass.** The N effect reaches quality and yield through persisted soil truth; the caller's claimed application is not trusted downstream.
