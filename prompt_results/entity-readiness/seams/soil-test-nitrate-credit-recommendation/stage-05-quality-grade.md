# Stage 5 - Quality and grade

Sufficiency and harvest grade reflect the net credited N, and a forged test
cannot manufacture quality.

## Evidence matrix

| Attribute | Value | Evidence |
|---|---|---|
| Uptake | `applyCropNutrientUptake` computes N/P/K sufficiency from the soil pool | source-verified `src/farmbench/engine/crop-nutrients.ts:250-325` |
| Quality | `nutrientQuality = min(N,P,K sufficiency) * burn factors * fruit-set` | source-verified `crop-nutrients.ts:300-314` |
| pH fold | `nutrientQuality * phQualityFactor(soil.ph)` | source-verified `src/farmbench/engine/agronomy.ts:1970-1976` |
| Daily quality | `dailyQualityProduct` | source-verified `src/farmbench/engine/phenology.ts:740-777` |
| Realised yield | `biologicalYield(potential, dailyQualityProduct)` | source-verified `src/farmbench/engine/yield.ts:28-33` |
| Potential yield | `yieldPotential` takes no quality input | source-verified `src/farmbench/engine/yield.ts:16-25` |
| Forged test | composites are derived from `field.soil`; no tool accepts nitrate; caller samplingConditions ignored | source-verified `soil-test.ts:405-418`, `field-work.ts:1123-1140`, `:1276-1281` |
| Invalid data | invalidated analytes yield `null` credit | source-verified `soil-test.ts:490-505` |

## Trace

Soil N -> `applyCropNutrientUptake` (sufficiency) -> `nutrientQuality` ->
agronomy quality inputs -> `dailyQualityProduct` -> `biologicalYield` -> harvest
yield and grade. The nitrate credit changes the soil pool that this chain reads,
so the net credited N does reach quality. `yieldPotential` is not on the quality
path; only `biologicalYield` applies the daily quality product.

## Gates

- Exposed/Reachable/Executed: **pass**.
- Effective: **pass** - the quality variable responds to the pool; the credit
  itself is state-derived.
- Observable: **pass** - field status and harvest results report quality.
- Durable: **pass**.
- Documentation drift (F5): the seam prompt cites `yield.ts#yieldPotential` as
  the nutrient-quality consumer; the actual consumer is
  `crop-nutrients.ts#applyCropNutrientUptake` -> `phenology.ts#dailyQualityProduct`
  -> `yield.ts#biologicalYield`.
