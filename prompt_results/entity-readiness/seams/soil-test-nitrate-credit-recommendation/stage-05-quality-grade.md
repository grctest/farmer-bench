# Stage 5 — Quality and grade

Sufficiency and harvest grade reflect the net credited N, and a forged test
cannot manufacture quality.

## Evidence matrix

| Attribute | Value | Evidence |
|---|---|---|
| Sufficiency | nitrogen sufficiency from uptake + fixation | source-verified `src/farmbench/engine/crop-nutrients.ts:261-265` |
| Quality product | `nutrientQuality` multiplies into daily quality | source-verified `crop-nutrients.ts:298-314` |
| Yield potential | `yieldPotential` (catalog × soil class × fitness × seed × population) | source-verified `src/farmbench/engine/yield.ts:17-25` |
| Realized yield | `biologicalYield(potential, dailyQualityProduct)` | source-verified `yield.ts:28-33` |
| Forged test | no caller nitrate; test derived from `field.soil` | source-verified `soil-test.ts:353-364`, `:770-786` |

## Trace

`nutrientQuality` from `applyCropNutrientUptake` feeds the daily quality product
that `biologicalYield` multiplies into yield (`yield.ts:28-33`). A caller cannot
invent a nitrate value, so a forged test is not possible through the public
surface. However, because settlement adds measured nitrate to the pool (F1),
taking a test *does* increase sufficiency and therefore quality/yield beyond the
true N supply.

## Gates

- Exposed/Reachable: **pass**.
- Effective: **partial** see F1 (quality responds to an inflated pool).
- Anti-forgery: **pass** (state-derived measurement).
- Reference note (F5): the prompt cites `yield.ts#yieldPotential` as the quality
  consumer, but `yieldPotential` does not take nutrient quality; the effective
  path is `nutrientQuality → daily quality → biologicalYield`. Recorded as a Low
  stale-reference finding.
