# Stage 2 — Forecast variables

Does `ForecastVariable` actually include a price variable, or only weather variables (the named suspect seam)?

## Intent (docs)

The persona exists to test "documented price forecasts with intervals and forecast-driven selling versus weather-only forecast variables" (prompt §1). [[lat.md/marketing-channels#Marketing plans]] states `createForecastSubmission` "captures price forecasts for later error analysis". [[lat.md/precision-agronomy]] lists the forecast variables an agent can use; they are agronomic/weather drivers. [[lat.md/validity]] requires verifiable outcomes. If the union is weather-only, the whole documented price-forecast tech tree is absent and the doc is wrong.

## Reality (code)

**The union is weather-only — the suspect seam is confirmed.** `src/farmbench/engine/info-state.ts:127-132`:

```ts
export type ForecastVariable =
  | 'tMaxC'
  | 'tMinC'
  | 'precipMm'
  | 'rainProbability';
```

There is no `'price'`, `'marketClose'`, `'cropPrice'` or any market member. `ForecastSubmission.variable` is typed to this union (`:140`) and `ForecastErrorRecord.variable` likewise (`src/farmbench/engine/marketing-plan.ts:259`), so price cannot enter calibration either.

**The tool parser closes the seam at the boundary.** `parseForecastVariable` (`src/farmbench/tools/registry/info-economy.ts:222-238`) accepts exactly those four canonical strings plus aliases `tmax`, `tmax_c`, `tmin`, `tmin_c`, `precip`, `rain_mm`, `rain_probability`, `rain_probability_pct`; anything else returns `null`. The `submit_forecast` handler turns `null` into `code: 'VALIDATION_ERROR'` with `reason: 'variable must be tMaxC, tMinC, precipMm or rainProbability'` (`:1025-1035`). A price forecast is therefore rejected before it reaches state.

**The engine validator is equally narrow.** `createForecastSubmission` (`marketing-plan.ts:201-254`) checks ranges only for `rainProbability` (0–100, `:229-234`), `tMaxC`/`tMinC` (−80–70, `:235-240`) and `precipMm` (0–500, `:241-245`); any non-weather value is either rejected upstream or would fall through with no price semantics.

**Doc cross-check.** [[lat.md/weather#Forecasts]] locates "intervals and confidence" in `ForecastInterval`/`WeatherForecast`/`forecastWeatherWithConfidence` — weather-only helpers in `engine/weather.ts`. [[lat.md/runner-scripts]] adds that `oracle_partial` has "no forecast-access hook ships yet". Nothing in `lat.md` describes a price variable that the code could implement.

## Runtime evidence

No probe possible (see Stage 1). The type union and parser are static facts; no seed is needed to show that `'price'` is not a member and is rejected by `parseForecastVariable`.

## Works / broken / missing

- **Works:** the four weather variables are consistently typed, parsed, validated and scored — internally coherent weather-forecast channel.
- **Broken:** [[lat.md/marketing-channels#Marketing plans]] says the same API captures price forecasts; there is no price member to capture.
- **Missing:** price variable, crop/target identity on a submission, and any interval type on `ForecastSubmission`.

## Fixes

See F-01 and F-04 in [findings-and-fixes.md](findings-and-fixes.md).
