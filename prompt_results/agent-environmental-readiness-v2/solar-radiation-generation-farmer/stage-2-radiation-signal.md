# Stage 2 — Radiation signal (solar farmer)

Verdict: **Works.**

## What works

- **[S]** `weather.ts#DailyWeather` and `#dailyWeather` generate seeded solar by day with cloud dimming normalised through `CLOUD_FACTOR_MEAN`, then validated by `validateDailyWeather` (`lat.md/weather.md#Daily weather`).
- **[S]** `weather.ts#forecastWeather:525+` derives a skill-limited outlook from the same seeded truth, with error scale `0.05 + 0.12 × horizonDays`; `#forecastWeatherWithConfidence:575` wraps p10/p50/p90 bands using `CENTRAL_80_Z` (documented in `lat.md/weather.md#Forecasts`).
- **[S]** `AMES_ANCHOR.solarMjPerM2PerDay = 15.3` is a published climate anchor (`calibrated-weather.ts:18`); regime multipliers are applied at `weather.ts:1633`.

## What is broken / missing for an AI agent

- **[S]** `F-04`: the regime multiplier is internal (`REGIME_SOLAR_WIND:1651-1663`) and the season anchor helper `amesSolarAnchorGapForRun:1666` is unpublished, so an agent cannot reconcile a year's observed solar with the anchor it was told to expect.

## Fix

Expose `regimeSolarMultiplier` and the season anchor gap through `buildObservation`; keep the daily `solarAnchorGapMj` as-is.

## Evidence

[S] `src/farmbench/engine/weather.ts:575,1633,1651-1671`, `src/farmbench/engine/calibrated-weather.ts:18,44`, `lat.md/weather.md#Daily weather, #Forecasts`.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **Works** against current source: stage 'Radiation signal'. Governing symbols re-verified in `src/`: `GENERATOR_REGISTRATION_KW`, `GENERATOR_REGISTRATION_FUEL_L`, `solarGddModifier`. Leading caveat: [High] the profit lens is a 1-day availability proxy, payback ignores metered output and mid-season calls settle a full year.
