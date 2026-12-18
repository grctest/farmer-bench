# Stage 4 - Impact bands

## What works (source-verified)

- **The pollination band now reaches crop stress.** `evaluateCropKillGates`
  (`src/farmbench/engine/crop-kill-gates.ts`, lines 140-188) multiplies the
  flowering heat factor by `(1 - domeLossPerDay)` when a dome is active, the
  crop is flowering, tMax exceeds the crop's heat threshold and the crop's own
  hot-day minimum is met (172-187). `floweringHeatMinimumHotDays` reads the
  per-crop `FLOWERING_HEAT_RULES` minimum, independent of dome arming (67-73).
- The whole-field path supplies `activeDome?.impactBandMidpoint` to the gate
  (`src/farmbench/engine/agronomy.ts`, lines 1620-1627 and 1913), and the
  per-zone path supplies it to `advanceAllZones` (`crop-zones.ts`, lines
  720-758; agronomy.ts 2117-2168).
- `thermalQuality` (agronomy.ts:2020-2032) feeds `dailyQualityProduct` and
  `dailyGrowthSufficiency` (`phenology.ts:831-859`, 1013-1024), so the band
  reaches `biologicalYieldPerAcre` and therefore harvested bushels.
- The dome's `tMaxUpliftC` raises tMax in agronomy settlement, which drives
  heat stress, flowering heat rules, kill gates, ET and drydown
  (`weather.ts:2098-2121`; agronomy.ts:1267-1274).
- `extremeSeverityMidpoint('heat_dome', 'cornPollinationLossPerDay')` resolves
  the published 5-10% band to 7.5%.

## Gaps for an agent

- **Severity and magnitude never scale the band.** `impactBandMidpoint` is the
  same fixed 0.075 for every dome, natural or campaign, low or high severity
  (events.ts:382-393, 851-862, 904-912). `EVENT_MAGNITUDES.heat_dome`
  (0.7-1.3) and `eventMagnitude` are not consumed by any dome settlement
  (N13).
- **The livestock mortality band is dead metadata.**
  `livestockHeatMortality: [0.015, 0.015]` is declared in
  `CALIBRATED_EXTREMES` but has no reader anywhere in `src/` (N15).
- **The flowering-heat alert ignores the dome band.**
  `observe-alerts.ts` lines 1346-1377 recompute the crop-rule factor only, so
  the alert can report a milder loss than agronomy applies (N12).
- The band applies only to flowering stands with a `FLOWERING_HEAT_RULES`
  group; development and grain-fill see only the temperature uplift. That is
  defensible for a "pollination" band, but it means the catalogued band is not
  a whole-season impact.

## Verdict

**Resolved for the old M1 (corn pollination band reaches quality/yield);
partial for livestock and severity scaling.** No runtime probe was run.
