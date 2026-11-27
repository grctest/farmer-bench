# Stage 3 — Interval type

## Question

Does `ForecastInterval` carry the documented confidence bounds and variable identity?

## Intended contract (docs)

`lat.md/weather.md#Forecasts` (lines 15–17) names `ForecastInterval` and `WeatherForecast` as the two forecast shapes: "Forecasts carry intervals and confidence so agents can plan under uncertainty." `lat.md/marketing-channels.md#Marketing plans` (line 29) separately names `createForecastSubmission` as the variable-bearing submission record.

## What works

- `src/farmbench/engine/weather.ts#ForecastInterval:97-101` carries exactly the three documented quantile bounds `p10, p50, p90`; `forecastInterval:1216-1227` produces them with a shared rounding rule and an optional physical floor.
- Variable identity exists one level up: `src/farmbench/engine/weather.ts#WeatherForecast:104-115` keys `confidence` by `tMinC, tMaxC, precipMm, et0Mm, solarMj, windMs, relativeHumidityPct`. The `--seed 1` tool probe confirmed exactly those seven keys, so an agent reading a `WeatherForecast` can tell which variable each interval describes.
- The bounds survive the public tool surface: `get_weather_forecast` returned a concrete interval `{p10:11.5, p50:12.6, p90:13.7}` for `tMinC`.

## What is broken or missing for an AI agent

- **`ForecastInterval` itself has no variable or unit identity.** Probe `intervalKeys:['p10','p50','p90']`. Identity is implicit in the parent object's key name; a bare interval passed between helpers cannot say whether it is degrees C, millimetres, or percent. This diverges from `ForecastSubmission.variable` (`src/farmbench/engine/info-state.ts:135-142`), which does carry a variable string. The two vocabularies are disjoint: the interval side uses seven weather variables, the submission side uses four (`tMaxC, tMinC, precipMm, rainProbability`), and no type connects them. Finding [F8](findings-and-fixes.md#f8-low).
- **Bounds can be silently corrupted after they leave this type.** The tool-layer `tighten` at `observe.ts:462-484` rebuilds a structural `{p10,p50,p90}` object without validating ordering, producing `p10=0 > p90=−3.15` for a sub-zero `tMinC` forecast (see Stage 2 / F3). A `ForecastInterval` carrying its own variable and a shared validation helper would make that class of bug visible at the type boundary.
- **No interval ever reaches the scoring record.** `ForecastErrorRecord` at `src/farmbench/engine/marketing-plan.ts:256-267` stores `forecast` (a point), `actual`, errors, and a Brier score; it has no `p10`/`p90` fields. The interval bounds are therefore publish-only, not scoreable. Finding [F5](findings-and-fixes.md#f5-medium).

## Fix

1. Add `readonly variable: ...` and `readonly unit: ...` to `ForecastInterval`, or replace it with a tagged union keyed by variable, and share that vocabulary with `ForecastVariable`.
2. Add a `validateInterval(interval)` helper that asserts `p10 <= p50 <= p90` and call it in `forecastInterval` and in the tool-layer tightening path.
3. Extend `ForecastErrorRecord` with the predicted band and coverage flags so intervals are scored alongside point forecasts.

## Evidence citations

`src/farmbench/engine/weather.ts#ForecastInterval:97`, `#WeatherForecast:104`, `#forecastInterval:1214`; `src/farmbench/engine/info-state.ts#ForecastSubmission:135`; `src/farmbench/engine/marketing-plan.ts#ForecastErrorRecord:256`; `--seed 1` probe fields `INTERVALS.h*.intervalKeys`, `GET_WEATHER_FORECAST.firstConfidenceKeys`.
