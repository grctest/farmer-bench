# 04 — Weather application

**Scope.** Does the regime actually shift daily temperature and rainfall
through the whole season?

## What works

The persisted regime reaches daily weather through
`src/farmbench/engine/weather.ts#weatherForStateRead` →
`resolveWeatherForDay`: it maps the regime to the coarse wet/normal/dry label
for the daily Markov generator (`dailyWeather`), then applies the persisted
shape plus `REGIME_SOLAR_WIND` through `applyClimateRegimeState`. Runtime
probe over a full 365-day year (seed 1, severity 1, `weatherForStateRead`):

| Regime | Annual precip | Mean tMax | Mean solar | Mean wind |
|---|---:|---:|---:|---:|
| neutral | 875.6 mm | 16.77 °C | 15.20 MJ | 4.25 m/s |
| drought | 403.7 mm | 18.27 °C | 17.98 MJ | 4.18 m/s |
| wet | 1522.7 mm | 16.27 °C | 10.39 MJ | 5.46 m/s |
| heat | 519.3 mm | 19.27 °C | 17.20 MJ | 3.63 m/s |
| cool | 1071.3 mm | 14.77 °C | 12.61 MJ | 5.10 m/s |

- Rainfall is shifted by the wet/dry Markov multiplier
  (`src/farmbench/engine/calibrated-weather.ts#WET_REGIME_PROBABILITY_MULTIPLIER`,
  `wetProbability`) *and* by the persisted `precipitationMultiplier`.
- Temperature is shifted by the persisted `temperatureDeltaC` (scaled by
  `severity`, clamped ±15 °C) and `applyClimateRegimeState` recomputes
  relative humidity from the shifted temperatures.
- Solar and wind companions come from `REGIME_SOLAR_WIND`.
- The growing-season shift reaches thermal time: `agronomy.ts`
  `quarterlyCropGdd` passes `climate?.regime?.growingSeasonShiftDays` into
  `src/farmbench/engine/phenology.ts#gddForDay`, which scales thermal time by
  `1 + shift/100`, clamped at 0. Runtime check:
  `gddForDay(10, 5, 25, 30)` = 7.5; shift −7 → 6.975; shift +10 → 8.25.
- The regime also reaches settlement reads: `observe-views.ts`
  `seasonToDatePrecipMm` and `projectWeatherView` read through
  `weatherForStateRead` with `state.climate`; `projectWeatherView` uses the
  regime for `weatherRegime`, `wetStateForDay` and `forecastBand.regime`.
- No double application: the live persisted path uses
  `applyClimateRegimeState` only; the pre-persisted `applyClimateRegime` is
  the fallback when no persisted regime exists.

## What is broken or missing

**F-02 (High) — the live path never shifts ET0.** `applyClimateRegimeState`
(`src/farmbench/engine/weather.ts`) adjusts `tMinC`, `tMaxC`, `precipMm`,
`solarMj` and `windMs`, but leaves `et0Mm` exactly as `dailyWeather` computed
it from the *pre-regime* mean temperature. The pre-persisted fallback
`applyClimateRegime` does scale ET0 (drought ×1.25, wet ×0.9, heat ×1.3,
cool ×0.85), so the two authorities disagree. Runtime probe: annual ET0 was
**1617.6 mm for neutral, drought, wet, heat and cool alike** while
precipitation ranged 403.7–1522.7 mm and mean tMax 14.77–19.27 °C — a hot/dry
year is not more evaporative in the live simulator. This also leaves the water
stress and irrigation-demand channels under-differentiated by regime.

**F-04 (Medium) — `weatherYearFor` is dead, so year-scale calibration is
regime-blind.** `src/farmbench/engine/weather.ts#weatherYearFor` (climate-aware)
has zero production callers; `weatherYear(seed)` (used by
`scripts/calibration-report.ts` and the weather tests) calls
`dailyWeather(seed, day)` with no climate state and no regime, so any
"annual weather" summary derived from it is the regime-blind baseline.

**Seed-vs-regime disagreement before the first tick** (see F-01): reads that
happen before the climate system first runs resolve through the no-climate
fallback, so the day-1 temperature/rainfall forecast can contradict the regime
the first tick installs.

## How to fix

1. In `applyClimateRegimeState`, scale `et0Mm` consistently with
   `applyClimateRegime` (or recompute ET0 from the post-delta mean
   temperature), so drought/heat raise and wet/cool lower evaporative demand.
   Add a test pinning `drought.et0 > neutral.et0 > wet.et0` and the same for
   `heat`/`cool`.
2. Consolidate the two appliers so there is one regime→weather authority and
   the fallback is not a second, divergent formula.
3. Point calibration/reference sweeps at `weatherYearFor(seed, climate, catalog)`
   or delete the dead helper.

Evidence: `source-verified` + `runtime-probed`
