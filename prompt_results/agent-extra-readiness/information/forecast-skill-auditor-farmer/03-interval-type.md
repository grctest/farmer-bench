# Stage 3 - Interval type

Verdict: **works**. `ForecastInterval` carries bounds, a central value and
optional variable identity.

## What the stage promises

`ForecastInterval` carries the documented confidence bounds and variable
identity.

## What the code does

- `src/farmbench/engine/weather.ts#ForecastInterval` (136-141):
  `variable?: ForecastVariable`, `p10`, `p50`, `p90`.
- `forecastInterval(point, sd, floor, variable)` fills the identity for each
  weather field (`forecastWeatherWithConfidence`, 662-683).
- `tightenForecastInterval` (1751-...) scales the bounds by the sensor
  multiplier and respects a floor; `coarsenForecastInterval` widens for free
  readers (`get_weather_forecast`, observe.ts:586-606).
- For submitted forecasts the interval travels as `p10`/`p90` on
  `ForecastSubmission` (`src/farmbench/engine/info-state.ts:136-148`), validated
  in `createForecastSubmission` (`src/farmbench/engine/marketing-plan.ts:360-380`).

## What works

- Bounds are present, ordered and validated (`p10 <= value <= p90`), and price
  intervals must be positive (marketing-plan.ts:372-380).
- The central value p50 equals the point forecast.

## Notes

- `variable` is optional, and `ForecastVariable` here is `keyof
  WeatherForecast['confidence']` (weather.ts:143), while the submission path
  uses the broader `ForecastVariable` from info-state.ts:128-133. Two exported
  types share a name and differ in scope (FC-04, Low).
- Runtime: **not re-probed**.
