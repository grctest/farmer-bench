# Gate 3 — Progressive and bounded (oats)

Verdict: **Pass (source-derived; not re-probed).**

- Daily quality is a geometric product of stress channels (`src/farmbench/engine/phenology.ts#dailyQualityProduct`).
- Water stress uses the small-grain Ky `{overall:1.0, boot_anthesis:1.3}` (`src/farmbench/engine/yield.ts:202`) via `waterStressCropIdFor('oats') === 'small_grain'` (`yield.ts:240-247`).
- Harvest moisture/delay losses are bounded (`drydownMoisture` floor at `min(8%, start)`; `moistureCoupledHarvestLossPct` in `src/farmbench/engine/harvest-moisture.ts`).
- Storage decay is clamped (`advanceStoredCropQuality`, 0.95 cumulative cap, `src/farmbench/engine/crop-quality.ts`); Night shrink/heating runs from `market-system.ts` callers (`grainNightShrinkLoss:665`, `advanceWetHoldingClocks:528`).
- Combine losses are capped (`combineLossFromSettings`, `src/farmbench/engine/harvest.ts`).

Evidence: source-verified.
