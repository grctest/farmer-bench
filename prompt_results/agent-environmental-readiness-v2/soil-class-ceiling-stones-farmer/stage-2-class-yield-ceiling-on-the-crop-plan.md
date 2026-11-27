# Stage 2 — Class yield ceiling on the crop plan

**Verdict: FUNCTIONAL — the cap is applied to real settled yield.**

- `src/farmbench/engine/crop-completion.ts:750` computes `soilClassMultiplier = soilClassYieldMultiplier(field.soilClass)` and passes it into `yield.ts#yieldPotential` at `:947-949`. `yieldPotential` (`src/farmbench/engine/yield.ts:17-25`) multiplies catalog max yield by that cap along with planting fitness, seed quality and population. The multiplier is stored on the stand at `crop-completion.ts:1030` and published as `ceilingMult` in the valuation row (`:1123`).
- A second grading factor at harvest (`crop-completion.ts:1742-1776`) calls `soilGradingQualityFactor` with `soilClass: undefined` (`1743`) — deliberately avoiding a double application of the class ceiling; the composite factor (compaction/stone/lime/rooting) is then multiplied into settled value at `:2162`.
- `soilGradingQualityFactor` itself would apply the class cap (`soil-grading.ts:457`) if a caller supplied soilClass, but the production caller does not — source-verified and correct.

Design intent: `lat.md/enterprise-economics.md#Varieties and soil grading` ("class yield ceilings and enterprise returns").
