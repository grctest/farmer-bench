# Stage 2 - Class yield ceiling on the crop plan

Question: does the cap apply to real settled yields rather than documentation only?

## Design intent

`lat.md/enterprise-economics.md`: "Soil-class drag is a fixed per-class ceiling ... so liming lifts pH sufficiency but cannot lift a class-B yield ceiling." The ceiling should reduce the yield potential of every stand.

## What works

- Whole-field planting applies it: `soilClassMultiplier = soilClassYieldMultiplier(field.soilClass)` (`src/farmbench/engine/crop-completion.ts:810`) is passed into `yieldPotential` (`crop-completion.ts:1039`) and stored on the stand (`soilClassMultiplier`, checked by `state/invariants.ts:991`).
- `yieldPotential` (`src/farmbench/engine/yield.ts:20`) multiplies the ceiling into the stand's potential.
- Observation publishes the multiplier for the field.

## What is broken or missing for an AI agent

- Zoned planting hardcodes the ceiling to 1. `plantZone` calls `yieldPotential({ ..., soilClassMultiplier: 1 })` (`src/farmbench/engine/crop-zones.ts:498`) and creates the stand with `soilClassMultiplier: 1` (`crop-zones.ts:540`). `lat.md/crops.md` states every field opens with two zones in the single realism mode, and zoned planting is the normal path, so the class ceiling is bypassed for most stands.
- Harvest grading also passes `soilClass: undefined` into `soilGradingQualityFactor` (`src/farmbench/engine/crop-completion-harvest.ts:700`), so the ceiling is not re-applied at settlement either.
- Net effect: a class-C field planted in zones yields as if it were class A+.

## How to fix

- Pass the real field class into `plantZone`: `soilClassMultiplier: soilClassYieldMultiplier(field.soilClass)` at both `crop-zones.ts:498` and `:540`.
- Either pass the class into harvest `soilGradingQualityFactor` or document that it is applied once at planting (and never in zones).
