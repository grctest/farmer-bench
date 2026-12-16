# Gate 3 — Progressive and bounded (sorghum)

Verdict: **Pass (source-derived; not re-probed).**

- Daily quality is a geometric product of stress channels (`src/farmbench/engine/phenology.ts#dailyQualityProduct`).
- Drought is priced by `1 − Ky·(1 − ETa/ETm)` (`src/farmbench/engine/yield.ts#etDeficitYieldFactor`); sorghum resolves to the single `overall: 0.65` band for every stage (`waterStressStageFor('sorghum') → 'overall'`, `yield.ts:282`), so the flatter curve is explicit and observable rather than an emergent fallback.
- Heat loss applies only above the 38 °C ceiling (`floweringHeatYieldFactor` with `upper_c: 38`).
- Harvest moisture/delay losses bounded (`src/farmbench/engine/harvest-moisture.ts#moistureCoupledHarvestLossPct`); storage decay clamped at 0.95 (`advanceStoredCropQuality`, `src/farmbench/engine/crop-quality.ts`).

Evidence: source-verified / committed-artifact.
