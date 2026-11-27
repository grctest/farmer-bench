# Stage 2 — Class yield ceiling on the crop plan

**Question:** does the cap apply to real settled yields rather than documentation only? **Verdict: works — the ceiling is a real settlement multiplier.**

## Design intent
`lat.md/enterprise-economics.md#Varieties and soil grading` states that `soilClassYieldMultiplier` scales yield by class and that liming cannot lift a class-B ceiling; `lat.md/crops.md#Yield and harvest` defines `yieldPotential` as the settlement base.

## What works
- `soilClassYieldMultiplier(field.soilClass)` is computed at planting-work-order completion (`src/farmbench/engine/crop-completion.ts:483-485`) and passed into `yieldPotential` (`:577`), which multiplies `catalogMaxYield × soilClassMultiplier × plantingFitness × seedQuality × populationFactor` (`src/farmbench/engine/yield.ts:17-24`). It is also stored on the crop stand (`:648`) and in `field.soilCeiling` (`:723-726`).
- Biological yield at harvest is `yieldPotential × cumulativeQuality` (`src/farmbench/engine/yield.ts:27-33`), so the ceiling propagates into the saleable lot and cash (`crop-completion.ts:1087-1108`).
- `soilGradingQualityFactor` exists as a combined lever (`src/farmbench/engine/soil-grading.ts:288-297`) but is not the path used for the class ceiling — the class reaches settlement through `yieldPotential`, which is sufficient.

## What is broken / missing for an AI agent
- `compactionYieldFactor`, `stoneQualityFactor`, `limeStalenessYieldFactor` and `soilGradingQualityFactor` are **uncalled**; class, compaction, stone and lime therefore reach yield through four separate partial paths, not the single documented factor. The agent cannot rely on the combined factor described in `lat.md/enterprise-economics.md`.
- No seeded counterfactual isolates the class ceiling's NAV effect; the `compaction_stone` lens (`src/farmbench/runner/lifecycle-drivers-environmental.ts:6-13`) does not vary soil class.

## How to fix
1. Either route settlement through `soilGradingQualityFactor` (class × compaction × stone × lime) and remove the duplicated per-effect paths, or document one canonical path per lever and keep the tables consistent.
2. Add a `soil_class` counterfactual lens (A vs C on the same opening) with a published NAV band proving the ceiling is consequential.
