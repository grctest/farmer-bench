# Weather humidity

## Scope

`relativeHumidityForDay`; does humidity actually vary with daily weather?

## Evidence

- `source-verified`
- `runtime-probed` (`probes/probe-weather-humidity.seed1.ts`)

## What works

- `relativeHumidityForDay` (`src/farmbench/engine/weather.ts:558`) derives the daily mean
  relative humidity from the day's own temperature range, mean temperature and
  precipitation, with an independent seeded `humidity` RNG coordinate and a bound of
  30–98 %:
  `78 − diurnalRange×1.2 − max(0, meanC−20)×1.5 + (precipMm > 0 ? 12 : 0) + anomaly`.
- `dailyWeather` (`src/farmbench/engine/weather.ts:460`) is the single generator, and
  `weatherForRunDay` / `weatherForStateRead` (`src/farmbench/engine/weather.ts:2199`) apply
  the climate regime plus the seeded summer heat-spike uplift before re-deriving humidity
  in `applyClimateRegime` (`src/farmbench/engine/weather.ts:1521-1530`). So the live
  humidity the agent reads is genuinely weather-linked, not a constant.
- `airTemperatureForPhase` (`src/farmbench/engine/weather.ts:597`) gives the aeration
  surface a phase-aware temperature (night = daily minimum, afternoon = daily maximum).

## Runtime numbers (seed 1, 365-day calendar)

| Metric | Value |
|---|---|
| RH min | 36.8 % (day 143) |
| RH max | 84.8 % (day 276) |
| RH mean | 63.9 % |
| Distinct RH values across the year | 222 |
| Rainy days (>0 mm) | 89 |
| Days where the regime-aware run-day RH differs from raw `dailyWeather` | 5 (heat-spike days) |
| Resulting aeration equilibrium min / max / mean | 10.39 / 19.69 / 15.7 % |

Monthly RH means range 54.8 % (May) to 69.4 % (November), and the derived equilibrium
swings from 13.7 % (May) to 17.0 % (November). Day 1 raw weather:
`tMinC -1.8, tMaxC 9.6, precip 2.2 mm, RH 82.7 %`.

## What is broken or missing

- No defects found. `relativeHumidityForDay` is called from `dailyWeather` and from the
  regime re-derivation, so humidity moves with the day's temperature, precipitation and
  regime.
- Caveat worth recording: the model is explicitly provisional (a linear diurnal-range
  formula, not a psychrometric RH-from-dewpoint), and the regime `applyClimateRegime`
  heat-spike uplift shifts temperature without shifting the precipitation draw; the
  humidity effect is therefore a linear re-derivation, not a physically coupled one.

## How to fix

- Optional calibration follow-up only: replace the linear RH model with a dew-point /
  saturated-vapour-pressure form consistent with
  `src/farmbench/engine/harvest-moisture.ts#saturationVaporPressureKpa`. No functional
  fix is required for the aeration loop.
