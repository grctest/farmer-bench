# Stage 3 — Deficit formation

**Functional for rainfed fields.** Dry spells accumulate an ET deficit relative to potential demand, and the deficit is priced; the demand side is generic and the deficit is not observable in millimetres.

## Design intent

`lat.md/crops.md#Yield and harvest` expects `1 - Y/Ym = Ky × (1 - ETa/ETm)` with stage-specific Ky; the persona wants a dry spell to accumulate an ET deficit relative to crop water demand.

## What works

- The former irrigation precondition is gone: `etWaterQualityFactor` (`agronomy.ts#etWaterQualityFactor:107-133`) now returns the `Math.min(legacyWaterQuality, etDeficitYieldFactor(...))` overlay for every stand with a recognized crop, checking only that `wsCrop` exists and `etPotentialMm > 0`. The `irrigated` argument is accepted but ignored.
- ETa comes from the live soil flux (`soilWeatherFlux.waterFlux.evapotranspirationMm`) and ETm from `localWeather.et0Mm × (drought ? 1.5 : 1) / 4` (`agronomy.ts:1142-1143`), so a dry soil profile produces `ETa < ETm` and a nonzero deficit.
- `etDeficitYieldFactor` computes `max(0, 1 - Ky × (1 - ETa/ETm))` (`yield.ts#etDeficitYieldFactor:239-255`), and the result becomes `waterQuality` in `advanceFieldCrop` (`agronomy.ts:1195-1200`), so it is a real yield input, not a notice.
- Telemetry records `etDeficitFactor` on the stand (`agronomy.ts:1180-1182`) and an alert fires below 0.85 (`observe-alerts.ts:868-879`).

## What is broken / missing for an AI agent

- ETa and ETm both scale from the same `et0/4` (`agronomy-field-weather.ts:204-205`, `agronomy.ts:1143`), so atmospheric drought (`×1.5`) raises supply and demand together when water is ample; the deficit only reflects soil-water depletion, not a crop-specific atmospheric demand shortfall.
- No deficit magnitude is observable — only the final multiplier. An agent cannot tell whether a 0.8 factor came from 2 mm or 20 mm of ET shortfall, nor project future deficit from the forecast.
- The overlay applies only to crop groups in `WATER_STRESS_KY` (`corn`, `soybean`, `small_grain`, `potato`, `sugar_beet`, `alfalfa`; `yield.ts:167-176`); other crops fall back to the flat `waterStress` multiplier.

## How to fix

Introduce a crop/stage ET crop coefficient so ETm is demand-specific (e.g. `et0 × Kc(stage)`), keep ETa as the water-limited flux, and publish `etActualMm`, `etPotentialMm` and `etDeficitMm` in telemetry/observation. Add a seeded test that the same soil moisture at two stages yields different deficits and bushels, and keep the `Math.min(legacy, Ky)` clamp so the overlay can only worsen a run.

Citations: [[lat.md/crops#Yield and harvest]], [[lat.md/weather#Daily weather]], [[lat.md/land-water#Irrigation timing]].
