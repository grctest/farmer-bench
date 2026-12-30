# 02 — Weather interval: does `forecastWeatherWithConfidence` produce calibrated intervals that age toward the realized day?

Lens: the interval must be real (derived from the same seeded truth), widen with horizon, and be
scored against the day that actually settles.

**Result: the interval mechanics are live and correctly shaped, but the regional path is
climate-regime-blind, so it is not calibrated against the weather the farm actually experiences
on non-neutral years (seed 1 is a drought year). This is the headline defect.**

## Live callers

`src/farmbench/engine/weather.ts#forecastWeatherWithConfidence` has these live callers:

- `src/farmbench/tools/registry/observe.ts:626` — `get_weather_forecast` (the public 1–7 day read).
- `src/farmbench/engine/observe-views.ts:5897` — field `weatherOutlook` (bands).
- `src/farmbench/engine/observe-views.ts:3435` — `weather.forecastOutlook` via `forecastBandDay`.
- `src/farmbench/engine/observe-alerts.ts#pestForecastAlerts`, `#publishedForecastBand`.
- `src/farmbench/tools/registry/field-work-advisory.ts:206` — pest pressure advisory.
- `src/farmbench/tools/harvest-gates.ts:125` — `forwardHarvestForecastMinC` (sugar-beet frost gate).
- `src/farmbench/tools/registry/info-advice.ts:134` — paid weather advice.
- `src/farmbench/tools/registry/foundation.ts:377` — livestock processor pickup risk.

The helper is therefore not dead: it drives the observation bands, the 7-day read, and decision
gates.

## Interval shape (runtime-probed, seed 1)

`probes/probe-forecast-loop.seed1.out` → `weatherInterval`:

| Horizon | `tMaxC` p10/p50/p90 | width |
|---|---|---|
| 1 | 10.4 / 12.6 / 14.8 | 4.4 |
| 2 | 6.0 / 9.8 / 13.6 | 7.6 |
| 3 | 5.4 / 10.6 / 15.8 | 10.4 |
| 7 | -5.0 / 6.4 / 17.8 | 22.8 |

- Width grows linearly with horizon because `forecastErrorScale(h) = 0.05 + 0.12*h` and the band
  is `±CENTRAL_80_Z * scale * per-variable-sd` (`src/farmbench/engine/weather.ts:1815-1870`).
- `p10 ≤ p50 ≤ p90` holds because `forecastInterval` raises `p90` to at least `p10` after a
  floor. Source: `src/farmbench/engine/weather.ts#forecastInterval`.
- The noise draw is shared by `forecastWeather` and the band width, so at horizon 0 the band is
  narrow and the point converges to the truth. `probes/probe-forecast-loop.seed1.out` shows the
  field `weatherOutlook` at horizon 0 with p10/p50/p90 `-1.1 / -0.8 / -0.5 °C` and the settled
  value alongside.

## The calibration defect (High, F-01)

`forecastWeather` resolves regional truth with `dailyWeather(seed, targetDay)`
(`src/farmbench/engine/weather.ts:713-714`). `dailyWeather` is the neutral generator. The real
settled day, and the calibration report, resolve through `weatherForRunDay`
(`src/farmbench/engine/weather.ts:2109`), which applies `climateRegimeForYear(seed, yearIndex)`
even when `state.climate.regime` is absent. For seed 1, year 0 resolves to `drought`
(`probes/probe-coverage-basis.seed1.out`), applying a temperature shift and precipitation
multiplier.

Measured on seed 1 (horizon 1, days 20–60, `src/farmbench/engine/weather.ts#forecastWeatherWithConfidence`):

- Coverage of the neutral baseline: **34/41 = 83.0%** (matches the nominal 80%).
- Coverage of the regime truth actually realized: **7/41 = 17.1%**.
- Mean `tMaxC` bias against the regime truth: **-2.12 °C**.

Same on a single day (probe `probe-coverage-basis.seed1.out`): day 3 neutral base `10.8 °C`,
realized drought-regime truth `12.8 °C`, tool p50 `9.8 °C`, calibration actual `12.8 °C`.

Affected surfaces, all of which pass no climate/year to the regional path:

- `get_weather_forecast` (`tools/registry/observe.ts:626`).
- `weather.forecastOutlook` (`engine/observe-views.ts:3435`): it supplies
  `field: { yearIndex, climate }` **without `fieldId`**, and `forecastWeather` discards
  `climate`/`yearIndex` whenever `fieldId` is absent (`weather.ts:713`).
- `forwardHarvestForecastMinC` (`tools/harvest-gates.ts:125`).

Field-scoped forecasts (`fieldId` present, e.g. `field weatherOutlook`) call `weatherForField`
→ `weatherForRunDay`, so they do apply the regime and match realized weather. The farm
therefore has two forecast realities: field-scoped (correct) and regional (neutral).

Fix: in `forecastWeather`, when `fieldId` is absent, resolve `weatherForRunDay({seed, climate:
field?.climate, yearIndex: field?.yearIndex ?? 0, day: targetDay})` instead of `dailyWeather`;
have `get_weather_forecast`, `forecastOutlook` and `forwardHarvestForecastMinC` pass the state's
`climate` and `yearIndex`. Also pass `state.climate` into `forecastCalibrationReport` /
`forecastIntervalCoverageAllVariables` so forecast and score use one basis.

## Verdict for this stage

The interval is real and ages correctly with horizon. On seed 1 the regional interval is not
calibrated against realized weather because it ignores the active climate regime.
