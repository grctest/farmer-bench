# 03 — Deficit formation

## Scope

Do dry spells actually accumulate an ET deficit relative to crop water demand at each growth stage?

## What works (whole-field path)

- On every agronomy tick, if a stand exists, `src/farmbench/engine/agronomy.ts#createAgronomySystem` evaluates:
  - `etActualMm = soilWeatherFlux.waterFlux.evapotranspirationMm` (the water the soil actually released this tick);
  - `etPotentialMm = (localWeather.et0Mm * (droughtForEt ? 1.5 : 1) * cropKc) / 4`;
  - `waterChannel = etWaterQualityFactor({cropId, stage, legacyWaterQuality, etActualMm, etPotentialMm, irrigated})`;
  - and writes `etDeficitFactor: waterChannel` and `waterStressKyStage` into `CropStandTelemetry` via `withStandTelemetry` (`src/farmbench/engine/crop-zones.ts`).
- `etWaterQualityFactor` = `Math.min(legacyWaterQuality, rainfedFactor)` where `rainfedFactor = etDeficitYieldFactor(cropId, etActualMm, etPotentialMm, stage)`.
- Runtime (seed 1, unzoned corn_early F-001 planted day 105): soil water sat at 80 mm; the whole-field stand's daily `waterQuality` dropped from 0.002 (day 105) to 0 for days 106–120, recovered after the 18.9 mm rain (0.063), fell back to 0, and so on. Harvest report shows `cumulativeDailyQuality: 0.334` and `waterQuality: 0` for the dry spells.

## What is broken (default zoned path)

- **The deficit is never formed for the crop the farmer actually grows.** In the zoned branch, `qualityForZone` (in `agronomy.ts` around the `advanceAllZones` call) returns
  `{ waterQuality: zoneWfps === undefined ? 1 : waterloggingStressFactor(zoneWfps), ... }`
  — a wetness penalty only. It never calls `etWaterQualityFactor`, `etDeficitYieldFactor` or reads the soil ET flux.
- Runtime (seed 1, F-001 zoned corn planted day 120): from day 140 to day 246 the field's soil water sat at the wilting point (80 mm) on most days, with only brief recharge spikes (129 mm after 56 mm rain, 115 mm after 42 mm rain). The zone stand's `qualityHistory[].waterQuality` was **1.0 on every day** (probe: `lastWaterQuality = 1` from day 121 to day 246), and `cumulativeQuality` stayed ~0.90 — produced by nutrient/thermal/pest channels, not water.
- The only drought behaviour on a zoned crop is the drought **kill gate** (`crop-kill-gates.ts`), which requires an active `drought` event and `stage === 'emergence'` with 5 near-zero water-quality days — unreachable because zoned `waterQuality` is never near zero.

## Why it matters

The dryland lens wants a dry spell to graduate into a stage-weighted deficit ("a dry spell at a critical stage is understood before it is too late"). On the default run, the soil-water truth is correct but the deficit never enters the crop's quality integral, so no depth or duration of dry spell (short of an unrelated frost/hail/heat kill) reduces yield. In seed 1 the zoned corn stand sat at wilting point through flowering and grain fill and its `cumulativeQuality` was indistinguishable from a well-watered stand.

## Fix

- In `agronomy.ts#createAgronomySystem`'s `qualityForZone`, compute the same water channel used by the whole-field path from `soilWeatherFlux.waterFlux.evapotranspirationMm`, the local `et0Mm`, the zone stage and `cropCoefficient(zoneStand.cropId, zoneStand.stage)`; take `Math.min` with the waterlogging factor.
- Persist the telemetry per zone (`advanceZoneTick` → `withStandTelemetry`) so `etDeficitFactor`/`waterStressKyStage` exist on `zone.cropStand` and can be projected by `observe.ts`.
- Add an engine test: a zoned stand held at the wilting point for 10 days must show `waterQuality < 0.5` and a lower `cumulativeQuality` than a well-watered zone under the same seed.

## Evidence classes

`source-verified` (`agronomy.ts`, `crop-zones.ts#advanceAllZones`, `yield.ts#etDeficitYieldFactor`), `runtime-probed` (seed-1 zoned vs unzoned traces).

