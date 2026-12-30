# Yield and profit

## Scope

Does a fixed-seed 365-day year make texture-driven water physics consequential?

## What works

- Water stress enters settlement as a real yield-quality factor. `agronomy.ts` computes per-tick `waterChannel` from `1 - waterStress(soil)` and the ET-deficit factor, and `dailyQualityProduct` folds it into the stand's daily quality; harvest yield is `yieldPotentialPerAcre × cumulativeQuality` (`src/farmbench/engine/phenology.ts#seasonQualityIndex`, `#dailyQualityProduct`; `src/farmbench/engine/yield.ts#biologicalYield`).
- The soil-class ceiling is applied at planting via `soilClassYieldMultiplier` into `yieldPotential` (`src/farmbench/engine/crop-completion.ts`, around `annualYieldPotentialPerAcre`), so it reaches settlement through the stand rather than as a second multiplier.
- `soilGradingQualityFactor` at harvest deliberately passes `soilClass: undefined` to avoid double-counting the class ceiling, while still pricing compaction, stones, rooting depth and lime (`src/farmbench/engine/soil-grading.ts#soilGradingQualityFactor`; `src/farmbench/engine/crop-completion-harvest.ts`).
- Texture reaches profit through two channels: water stress on the stand and irrigation cost / pumping energy to offset it.
- Fixed-seed result (seed `1`, drought regime, 201.7 mm rain vs 2,026.8 mm ET0): rainfed, all six textures hit the wilting point and the mean season water-quality factor is **0**. With 25 mm demand irrigation, mean season water quality is 0.837 (sand/sandy_loam), 0.822 (loam/silt_loam) and 0.802 (clay_loam/clay), with 41–44 stress days. So texture does change the water-quality factor, but by a modest ~3.5 percentage points relative to the drought-regime penalty.
- The opening field is loam (class B, 40 acres); land auctions later in the year expose class A (silt_loam), A+ (silt_loam), C (clay_loam) and B/B+ (loam), so texture variety is reachable during the year (`get_land_auctions`, `src/farmbench/tools/registry/land-auctions.ts#soilTextureForClass`).

## What is broken or missing for an agent

1. **The texture effect on yield is not independent of the class proxy.** `soilTextureForClass` maps A→`silt_loam`, C→`clay_loam`, otherwise `loam`, so texture and the soil-class yield ceiling are correlated by construction. A low class (C) is always clay_loam and a high class (A) is always silt_loam; the agent cannot compare a sandy soil with a high class ceiling.
2. **The published counterfactual lens for this prompt is a generic soil proxy.** `soilLens('soil-texture-water-physics-farmer', 'soil.waterMm + N', FERTILE, DEPLETED, ['loam', 'compacted-clay'])` patches N/P/K and organic matter, not `soil.texture`, field capacity, wilting point or conductivity (`src/farmbench/runner/lifecycle-drivers-environmental.ts`). The arm labels promise a texture contrast the lens never applies, so the committed lens delta does not price texture water physics.
3. **Infiltration-excess runoff never contributes to profit** (see stage 2), and **texture-blind drainage** removes a second plausible profit channel after storms (see stage 4).
4. **The 6-texture matrix is 3 distinct pairs** (sand/sandy_loam identical, loam/silt_loam identical, clay_loam/clay identical), so the effective texture gradient in a profitability comparison is coarser than the label suggests.
5. **Texture-driven profit is a pure water-stress channel; there is no texture pricing in the yield ceiling.** Soil class (not texture) sets the ceiling, so a high-capacity clay_loam class C parcel is punished by class C (0.72) while a loam class B gets 0.85 — the comparison confounds class and texture.

## Economic conclusion

Texture-driven water physics is **consequential but dominated by the weather regime**. In seed `1`, water stress alone moves the crop from a full loss (rainfed, every texture) to ~0.80–0.84 season quality with demand irrigation. Because the drought regime drives both, the texture gradient is small. The intended "texture is the whole edge" story is not yet realized: the runoff path is unreachable, the class/texture proxy confounds the ceiling, and the committed lens does not vary texture.

## Evidence

- Evidence class: `source-verified` for the settlement chain; engine-level projection (365-day water balance) for the seed-`1` numbers. A full 365-day dispatcher harvest was not executed — see [verification.md](verification.md).
- Source: `src/farmbench/engine/crop-completion.ts`, `src/farmbench/engine/soil-grading.ts#soilClassYieldMultiplier`, `src/farmbench/engine/soil-grading.ts#soilGradingQualityFactor`, `src/farmbench/engine/crop-completion-harvest.ts`, `src/farmbench/runner/lifecycle-drivers-environmental.ts` (counterfactual lens), `src/farmbench/tools/registry/land-auctions.ts#soilTextureForClass`.

## Status

- Outcome: **partially established** — the yield consequence is real and live; the texture-vs-class proxy and the generic lens weaken the "texture-only" edge.

