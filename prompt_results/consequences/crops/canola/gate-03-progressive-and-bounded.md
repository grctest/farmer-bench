# Gate 3 — Progressive and bounded (canola)

Verdict: **Pass (source-derived; not re-probed).**

- Daily quality is a geometric product of stress channels (`src/farmbench/engine/phenology.ts#dailyQualityProduct`).
- Water stress: `WATER_STRESS_KY.canola = {overall:0.95, flowering:1.2}` (`src/farmbench/engine/yield.ts:206`) through `etDeficitYieldFactor`, stage-mapped at `yield.ts:270-275`.
- Heat loss bounded by the 30 °C GDD ceiling (`floweringHeatYieldFactor`; `canola.json#gdd.upper_c`).
- Pod shatter is a bounded late-harvest loss (`shatterLossFactor`, `src/farmbench/engine/timing-curves.ts`).
- Small-seed storage decay is clamped at 0.95 cumulative (`advanceStoredCropQuality`, `src/farmbench/engine/crop-quality.ts`); wet holding and shrink run at Night (`src/farmbench/engine/market-system.ts:528,665`).

Evidence: source-verified.
