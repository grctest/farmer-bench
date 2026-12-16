# Stage 2 — Weather interval

Question: does `forecastWeatherWithConfidence` produce calibrated intervals that age toward the realized day?

## What works

- `src/farmbench/engine/weather.ts#forecastWeatherWithConfidence` requires a target day 1–365, a horizon 0–7 and `issuedDay === targetDay - horizonDays`, perturbs seeded truth with `forecastErrorScale(horizon) = 0.05 + 0.12*horizon`, and wraps the point in `forecastInterval(value, sd, min, variable)` using `CENTRAL_80_Z` (1.28155) for p10/p90 (source-verified).
- Intervals never invert: `p90 = max(p10, p90)` and only variables with a real physical floor pass a `minimum`.
- `tightenForecastInterval` narrows a band by a sensor scale without clipping a signed temperature p10 to zero, and it is applied by the forecast/advice tools.

## What is broken or missing

- The error scale grows linearly with horizon but the interval is symmetric around the perturbed point; nothing reconciles the published band with realized outcomes (that is the job of coverage scoring, Stage 6).

## Evidence

- Source-verified: `weather.ts` lines ~1750–1900; `forecastErrorScale`.
