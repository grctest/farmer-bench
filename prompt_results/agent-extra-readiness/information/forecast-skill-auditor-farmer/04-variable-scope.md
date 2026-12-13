# Stage 4 - Variable scope

Verdict: **works**. `ForecastVariable` covers price, so the suspected
weather-only seam is not present on the submission path.

## What the stage promises

`ForecastVariable` covers every variable the docs promise, including price.

## What the code does

- `src/farmbench/engine/info-state.ts#ForecastVariable` (128-133):
  `tMaxC | tMinC | precipMm | rainProbability | price`.
- `isPriceForecastVariable` (168-171) is the shared predicate used by the
  submission record, the calibration report and the interval coverage.
- `src/farmbench/engine/weather.ts` declares a *different*
  `ForecastVariable = keyof WeatherForecast['confidence']` (143) for weather
  intervals only; it does not gate submissions.
- The submission tool's `parseForecastVariable` accepts all five plus aliases
  (`src/farmbench/tools/registry/info-economy.ts:214-265`), and
  `lat.md/marketing-channels.md#Marketing plans` promises price calibration.

## What works

- Price forecasts are first-class: subject validation, positive-value checks
  and price intervals (`createForecastSubmission`,
  `src/farmbench/engine/marketing-plan.ts:362-380`), scoring against recorded
  closes (`forecastCalibrationReport`, 481-489) and interval coverage
  (`forecastIntervalCoverageAllVariables`, 664-679).

## Notes

- The weather.ts homonym is a Low-level API confusion (FC-04), not a blocker.
- Runtime: **not re-probed**.
