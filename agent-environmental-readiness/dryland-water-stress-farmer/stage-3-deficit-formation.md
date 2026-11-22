# Stage 3 — Deficit formation

Do dry spells accumulate an ET deficit relative to crop water demand at each growth stage? **Physically yes, semantically no.** Soil water genuinely falls during dry spells (and drought events), and the code computes an `ETa/ETm` ratio through the canonical Ky relation — but the resulting deficit is routed only into a factor that is bypassed for rainfed stands, and "crop water demand" is reference ET rather than a stage-specific quantity. [[lat.md/crops#Yield and harvest]]

## What works

- A dry spell is physically representable. On non-wet days `dailyWeather` sets `rainIntensity = 0` so `precipMm = 0` (`weather.ts#dailyWeather:121-126`); consecutive dry days drain soil through the ET term of `updateSoilWithFlux` (`soil.ts#updateSoilWithFlux:360-365`). A catalogued drought event (`events.json:5-12`) forces `precipMm = 0` and `et0Mm × 1.5` for 28 ticks (`agronomy.ts:695-696`), so a 7-day dry spell is a real state perturbation.
- The deficit math exists. `etDeficitYieldFactor` (`src/farmbench/engine/yield.ts#etDeficitYieldFactor:190-206`) computes `etRatio = min(1, ETa/ETm)` and returns `max(0, 1 − Ky × (1 − etRatio))`, the canonical `1 − Y/Ym = Ky(1 − ETa/ETm)` relation. `WATER_STRESS_KY` (`:118-125`) supplies crop/stage Ky values such as corn `VT_R1 = 1.5` versus `V6_V12 = 0.4`.
- The agronomy tick actually assembles the inputs each tick: `etActualMm = soilWeatherFlux.waterFlux.evapotranspirationMm` (realized ET from the soil balance) and `etPotentialMm = (localWeather.et0Mm * (drought ? 1.5 : 1)) / 4` (`agronomy.ts:1128-1129`). When soil dries toward wilting point, ETa falls below ETm, so a deficit *is* computed. [[lat.md/weather#Daily weather]]

## What is broken or missing for an AI agent

- **The computed deficit is discarded for rainfed stands (F-01).** The inputs above are passed to `etWaterQualityFactor` (`agronomy.ts:1124-1135`), whose first guard is `!input.irrigated` → `return input.legacyWaterQuality` (`:107-114`). `irrigated` is derived from `state.water?.irrigationEvents` filtered by field and year (`:1130-1134`). With no irrigation events, the ETa/ETm ratio and the Ky lookup never execute. The deficit is formed in the soil and measured in the flux, then dropped at the yield boundary.
- **ETm is not crop water demand at the stage.** `etPotentialMm` is reference ET (`localWeather.et0Mm`) scaled by a drought flag and divided by four (`agronomy.ts:1129`); there is no per-stage crop coefficient in the flux. So even when the Ky overlay fires for an irrigated stand, the "demand" side is not stage-specific — only the Ky multiplier is.
- **No deficit is persisted or observable.** There is no `etDeficitMm` on `CropStand`/`DailyQualityRecord` and no observation field (`observe.ts#FieldObservation:173-190`, `buildObservation:667-707`). The agent cannot see a deficit accumulating and therefore cannot "understand a dry spell before it is too late." [[lat.md/tools#Observations]]
- **Dry-spell intensity is uncalibrated.** `gammaPrecipMm` (`calibrated-weather.ts:160-181`) has no production caller; wet/dry sequences come from the monthly-normal generator (Stage 2). [[lat.md/weather#Daily weather]]

## How to fix

1. Compute and persist `et0Mm`, `etActualMm` and `etDeficitMm` on the daily quality record / field seam during the agronomy tick, regardless of irrigation status, and surface them in `FieldObservation` (`observe.ts:173-190`).
2. Add a per-stage crop coefficient so ETm reflects demand at `emergence`/`vegetative`/`flowering`/`grain_fill`; reuse `waterStressStageFor` (`yield.ts:152-173`) so the same stage vocabulary drives both demand and Ky.
3. Remove the `!irrigated` early return in `etWaterQualityFactor` (`agronomy.ts:108`) for rainfed stands (Stage 4 fix) so the measured deficit reaches yield, and add a seeded test asserting a lower `waterQuality` on a dry-day sequence for an unirrigated corn stand at `flowering`.

## Evidence

Source-verified: `yield.ts:118-125,190-206`; `agronomy.ts:98-124,521-525,694-702,1124-1135`; `soil.ts:345-430`; `weather.ts:103-148`; `calibrated-weather.ts:143-181`; `catalog/data/events/events.json:5-12`; `observe.ts:173-190,667-707`. Runtime seeded probe unavailable (environment EIO), see folder README.
