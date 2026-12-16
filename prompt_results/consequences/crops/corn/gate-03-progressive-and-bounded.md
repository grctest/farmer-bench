# Gate 3 — Progressive and bounded (corn)

Verdict: **Pass (source-derived; not re-probed).**

- GDD advances only when the seedbed is trafficable and the thermal gate is open; a cold/waterlogged field loses growing days instead of banking heat (`src/farmbench/engine/agronomy.ts` pass; `src/farmbench/engine/soil.ts#isTrafficable`).
- Daily quality is a geometric product of stress channels, so one failed channel drags the stand toward zero instead of averaging away (`src/farmbench/engine/phenology.ts#dailyQualityProduct`).
- Water stress is the ET-deficit path `1 − Ky·(1 − ETa/ETm)` (`src/farmbench/engine/yield.ts#etDeficitYieldFactor`, `#WATER_STRESS_KY`); corn Ky is `overall 1.3`, `VT_R1 1.5`, `R2_R5 0.8` (`src/farmbench/engine/yield.ts:199-200`).
- Harvest moisture/delay losses are bounded: `drydownMoisture` floors at `min(8%, start)` and `moistureCoupledHarvestLossPct` adds 0.4/point above safe moisture, 0.5/point below the dry-shatter threshold and 0.3/day delayed (`src/farmbench/engine/harvest-moisture.ts`).
- Storage decay is clamped: `advanceStoredCropQuality` caps cumulative loss at 0.95 and drops zero-quantity lots (`src/farmbench/engine/crop-quality.ts`); integer lot quantities are quantized in `src/farmbench/engine/drying.ts`.

No instant arbitrary reset was found. Evidence: source-verified.
