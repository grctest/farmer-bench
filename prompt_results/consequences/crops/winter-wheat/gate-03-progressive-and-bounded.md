# Gate 3 — Progressive and bounded (winter_wheat)

Verdict: **Pass (source-derived; not re-probed).**

- Daily quality is a geometric product of stress channels (`src/farmbench/engine/phenology.ts#dailyQualityProduct`); winter wheat is the only long-day crop, and `photoperiodFactor`/`solarGddModifier` modulate thermal advance (`phenology.ts`).
- Water stress uses the small-grain Ky `{overall:1.0, boot_anthesis:1.3}` (`src/farmbench/engine/yield.ts:202`) via `waterStressCropIdFor('winter_wheat') === 'small_grain'` (`yield.ts:240-247`).
- Frost/heat losses are bounded by kill gates and `floweringHeatYieldFactor` (25 °C upper GDD ceiling from `winter_wheat.json`).
- Harvest moisture/sprout/DON losses are bounded: `moistureCoupledHarvestLossPct` (`src/farmbench/engine/harvest-moisture.ts`), `donAdjustedMycotoxinRisk` and `germinationDecayPctPer30Days` (`src/farmbench/engine/crop-quality.ts`).
- Storage decay clamps at 0.95 cumulative (`advanceStoredCropQuality`).

Evidence: source-verified.
