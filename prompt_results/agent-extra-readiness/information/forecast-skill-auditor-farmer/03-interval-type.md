# 03 — Interval type: does `ForecastInterval` carry the documented bounds and variable identity?

Lens: `src/farmbench/engine/weather.ts#ForecastInterval` should carry the confidence bounds and
the variable identity promised by `lat.md/weather.md#Forecasts`.

**Result: yes in the engine type; identity is stripped on the published observation/free paths.**

## Type definition

`src/farmbench/engine/weather.ts:221-228`:

```ts
export interface ForecastInterval {
  readonly variable?: ForecastVariable;
  readonly p10: number;
  readonly p50: number;
  readonly p90: number;
}
export type ForecastVariable = keyof WeatherForecast['confidence'];
```

- `p10/p50/p90` are required, matching `lat.md/weather.md#Forecasts`.
- `variable` is optional and is populated by `forecastInterval(..., variable)` inside
  `forecastWeatherWithConfidence` (`weather.ts:1829-1848`), so every engine-produced interval
  carries its identity: `tMinC`, `tMaxC`, `precipMm`, `et0Mm`, `solarMj`, `windMs`,
  `relativeHumidityPct`.
- `tightenForecastInterval` preserves `variable` (`weather.ts:1853-1868`).
- `publishedBand` / `publishedForecastBand` (`engine/observe-alerts.ts:2387-2418`) project only
  `p10/p50/p90`; the enclosing object keys (`tMinC`, `tMaxC`, …) carry the identity instead of a
  `variable` field. That is coherent for the observation.

## Free-tier `get_weather_forecast` drops `variable`

- `coarsenForecastInterval` (`tools/registry/observe.ts:130-142`) returns `{ p10, p50, p90 }`
  with no `variable`, so the default (no `weather_premium` subscription) `get_weather_forecast`
  returns bands whose interval objects lack the `variable` tag.
- Runtime-probed on seed 1: `probes/probe-forecast-loop.seed1.out` → every horizon has
  `variableTag: null` (`bandDetail: "coarse"`).
- A `weather_premium` subscription returns the detailed forecast with `variable` intact
  (`bandDetail: "premium"`).
- This is a minor type/surface inconsistency: the same `ForecastInterval` type appears with and
  without its identity depending on subscription tier. Fix: preserve `interval.variable` in
  `coarsenForecastInterval` (copy the same way `tightenForecastInterval` does).

## Non-inverted guarantee

`forecastInterval` clamps lower bounds for non-negative variables and enforces
`p90 = Math.max(p10, p90)` so a physical floor can never publish an inverted interval. Probe:
`bandUnordered: false` on all 7 horizons, including negative temperature p10.

## Verdict for this stage

The engine type carries the documented bounds and (when produced) variable identity. The premium
and observation paths keep it; the free `get_weather_forecast` coarsening path strips it.
