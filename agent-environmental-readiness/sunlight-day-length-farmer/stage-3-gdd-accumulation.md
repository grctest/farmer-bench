# Stage 3 — GDD accumulation

Does each day add heat units from actual daily temperature, with the right base and upper cutoff, rather than advancing a flat calendar? **Yes for temperature-driven thermal time.** `gddForDay` uses the crop base/upper temperatures and real daily tMin/tMax, and the result is applied four times a day and accumulated into the stand. The failure is narrower but decisive for this persona: **solar radiation is generated every day but never consumed by development**, so the "sunlight" half of the light-and-thermal edge is cosmetic. [[lat.md/weather#Daily weather]] [[lat.md/crops#Crop development]]

## What works

- `gddForDay(baseTempC, tMinC, tMaxC, upperTempC)` (`src/farmbench/engine/phenology.ts:188-208`) computes `max(0, (min(tMax,upperTempC) + max(tMin,baseTempC))/2 − baseTempC)`: correct base and upper cutoff, zero floor. `dailyWeather` (`src/farmbench/engine/weather.ts:103-148`) supplies real seeded tMin/tMax; `weatherForRunDay` (`:956-971`) adds regime effects; `fieldWeather` (`:348-394`) adds field-local variation.
- `quarterlyCropGdd` (`src/farmbench/engine/agronomy.ts:468-496`) divides one day's thermal GDD by 4; `createAgronomySystem` calls it on each phase tick (`:721-730`) using local tMin/tMax and the field's soil temperature. Four ticks/day reconstruct the daily total. [[lat.md/simulation#Tick ordering]]
- The gated value flows through `advanceFieldCrop` (`src/farmbench/engine/crop-completion.ts:1326-1385`) into `advanceCropStandTick` (`phenology.ts:252-338`), which does `gddAccrued = stand.gddAccrued + input.gdd` (`:290`) and `stage = stageForGdd(gddAccrued, gddTarget)` (`:294`). `stageForGdd` (`phenology.ts:211-225`) uses fraction bands (planted/emergence <0.15, vegetative <0.5, flowering <0.7, grain_fill <0.95, mature). This is genuine per-tick state mutation, not a label. [[lat.md/crops#Crop development]]
- Thermal quality also reaches yield: `heatStressFactor`/`frostStressFactor` feed `thermalQuality` (`agronomy.ts:891-898,1150`), and `growthGdd`/`growthSufficiency` drive the nightly `biologicalYieldPerAcre` integral (`phenology.ts:315-336`).

## What is broken or missing for an AI agent

- **F-01 — solar radiation is dead data for development.** `DailyWeather.solarMj` is generated at `weather.ts:128` (`max(2, 8 + 12*sin(day/365*PI))`), validated at `:210`, and forecast at `:277,308`; there are no other references in `src/`. `gddForDay` consumes only temperatures. Neither `applyClimateRegime` (`weather.ts:609-652`) nor `applyClimateRegimeState` (`:923-946`) modifies solar. So a sunny vs cloudy day changes nothing about GDD, stage, quality or yield — the agent's solar-radiation reading has zero consequence. [[lat.md/weather#Daily weather]]
- **F-01 detail — the solar curve is not seeded, not cloud-coupled and not location-based.** It is a pure calendar sinusoid with annual mean ≈15.6 MJ, only loosely matching `AMES_ANCHOR.solarMjPerM2PerDay = 15.3` (`calibrated-weather.ts:27`); it ignores precipitation/cloud, seed and latitude. `AMES_ANCHOR` itself has no live-generator consumer (only `amesPrecipitationAnchorGapMm`, `calibrated-weather.ts:38-40`).
- **F-08 — dead duplicate day-advance helpers.** `advanceStandDay` (`phenology.ts:228-249`) and `advanceStandDayWithClimate` (`:666-716`) are not called by the live season (caller trace: zero callers for the latter); aliases `vernalizationFraction` (`:613`) and `daylightResponseFactor` (`:615`) are unused. The live path is `quarterlyCropGdd → effectiveGddForDay → advanceCropStandTick`, so there are multiple "ways to advance a stand" of which only one is real.
- The GDD math itself is a coarse trapezoid (single upper cutoff on tMax, base floor on tMin) with provisional crop targets; [[lat.md/validity#Calibration and performance]] notes modeled yields still need external calibration.

## How to fix

1. Make solar radiation consequential: add a bounded, seeded, cloud-coupled `solarMj` (derive from `AMES_ANCHOR.solarMjPerM2PerDay` and rain/`SPATIAL_WEATHER_CORRELATION`) and consume it in `gddForDay`/`effectiveGddForDay` (e.g. a radiation-modified thermal response for sensitive stages), or in a dedicated `solarQuality` channel folded into `dailyQualityProduct` (`phenology.ts:341-379`). Add a counterfactual test: same temperatures, different solar → different stage timing/quality.
2. Delete or route the dead `advanceStandDay`/`advanceStandDayWithClimate`/alias helpers so there is one live advance path, and document it.
3. Recalibrate GDD targets against the single-season horizon (see stage 2) and add seeded assertions on day-of-maturity per crop.

## Evidence

Source-verified: `phenology.ts:188-225,228-249,252-338,341-379,613,615,666-716`; `agronomy.ts:468-496,721-730,891-898,1150`; `crop-completion.ts:1326-1385`; `weather.ts:24-41,103-148,609-652,923-946,956-971`; `calibrated-weather.ts:17-40`. Runtime probe unavailable (environment EIO), see folder README.
