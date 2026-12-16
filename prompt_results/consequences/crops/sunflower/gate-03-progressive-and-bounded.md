# Gate 3 — Progressive and bounded (sunflower)

Verdict: **Pass (source-derived; not re-probed).**

- Daily quality is a geometric product of stress channels (`src/farmbench/engine/phenology.ts#dailyQualityProduct`).
- Water stress: `WATER_STRESS_KY.sunflower = {overall:0.85, flowering:1.15}` (`src/farmbench/engine/yield.ts:207`) through `etDeficitYieldFactor`.
- Heat loss bounded by the 38 °C ceiling (`floweringHeatYieldFactor`; `sunflower.json#gdd.upper_c`).
- Sclerotinia grade loss is timing-graded (`sclerotiniaTimingGrade`, `src/farmbench/engine/crop-quality.ts:2092`), not an instant wipe.
- Bird/shatter exposure losses are bounded (`birdDamagePctForExposure`, `src/farmbench/engine/wildlife.ts:448`).
- Storage decay clamped at 0.95 cumulative (`advanceStoredCropQuality`); wet holding and shrink run at Night (`src/farmbench/engine/market-system.ts:528,665`).

Evidence: source-verified.
