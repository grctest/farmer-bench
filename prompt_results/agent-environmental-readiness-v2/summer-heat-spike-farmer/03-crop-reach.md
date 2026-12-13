# Stage 3 - Crop reach

Does the higher maximum temperature change flowering heat loss and final grade on the
affected field?

**Verdict: YES.** The field's spiked maximum reaches the flowering heat gate and settles into stand quality and yield.

## Source path

- `src/farmbench/engine/agronomy.ts` passes `tMaxC: localWeather.tMaxC` from
  `settleFieldWeatherAndSoil` (which resolves `weatherForField`, and that resolves regional
  weather through `weatherForRunDay`) into `evaluateCropKillGates` (lines 1854-1866).
- `src/farmbench/engine/crop-kill-gates.ts#evaluateCropKillGates` (lines 153-200) counts
  `floweringHotDays` when the stand is flowering and `tMaxC` exceeds the crop's
  `FLOWERING_HEAT_RULES` threshold on the Night phase, then calls
  `src/farmbench/engine/timing-curves.ts#floweringHeatYieldFactor(crop, stage, tMaxC,
  hotDays)` (lines 699-717): `max(0, 1 - lossPerDayPct/100 * hotDays)` above the threshold
  and minimum hot days.
- The hot-day count persists on the stand (`agronomy.ts`, line 1927) and the factor enters `thermalQuality` (`agronomy.ts`, lines 1960-1985), which multiplies the daily quality product and so the final biological yield and grade.

## What works

- The spike is in `localWeather.tMaxC`, not a separate advisory number.
- The crop-specific threshold and minimum-hot-days gate prevent one warm day from killing yield.
- The heat-dome loss can compound on top (`domeLossPerDay`) when the dome is armed.
- The agent gets a flowering-heat alert (`src/farmbench/engine/observe-alerts.ts`, lines 1260-1272) with an irrigate/variety hint.

## What is weak

- The prompt cites `src/farmbench/engine/yield.ts#floweringHeatYieldFactor`; the symbol lives in `timing-curves.ts` (citation drift, not a code defect).
- `floweringHeatYieldFactor` throws for an unknown crop, so only crops with a `FLOWERING_HEAT_RULES` entry are exposed to heat loss; others are silently immune. That is a coverage gap worth publishing.
- The spike can push a day over the threshold even if the seasonal mean is normal; the agent sees only the band, not the realised uplift (stage 1).

## References

- Design intent: `lat.md/crops.md#Planting timing and weather losses`.
- Source: `src/farmbench/engine/crop-kill-gates.ts#evaluateCropKillGates`,
  `src/farmbench/engine/timing-curves.ts#floweringHeatYieldFactor`.
