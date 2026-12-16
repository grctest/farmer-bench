# Gate 3 — Progressive and bounded (soybean)

Verdict: **Pass (source-derived; not re-probed).**

- Daily quality is a geometric product of stress channels (`src/farmbench/engine/phenology.ts#dailyQualityProduct`).
- Water stress: `WATER_STRESS_KY.soybean = {overall:0.85, R1_R2:0.5, R3_R5:1.1}` (`src/farmbench/engine/yield.ts:201`), applied via `etDeficitYieldFactor` with `waterStressStageFor` mapping flowering→R1_R2 and grain_fill→R3_R5 (`yield.ts:263-266`).
- Harvest moisture/delay losses bounded (`src/farmbench/engine/harvest-moisture.ts#moistureCoupledHarvestLossPct`); soybean EMC and the 0.5 bu/ac shatter rule are calibrated constants (`src/farmbench/engine/calibrated-weather.ts#soybeanEmcMoisturePct`, `#soybeanShatterBushelsPerAcre`).
- Combine losses are capped (`combineLossFromSettings`, 25% rotor cap, 0.5 cracked cap, `src/farmbench/engine/harvest.ts`).
- Storage decay clamped at 0.95 cumulative (`advanceStoredCropQuality`, `src/farmbench/engine/crop-quality.ts`).

Evidence: source-verified.
