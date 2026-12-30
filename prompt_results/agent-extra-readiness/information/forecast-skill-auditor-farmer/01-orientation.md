# 01 — Orientation: does the read surface expose forecast intervals, forecast tools and the submission schema?

Lens: an AI agent opening a 365-day season on `--seed 1` needs to discover (a) forecast intervals,
(b) the forecast tools it can call, and (c) the arguments those tools accept.

**Result: works, with a discoverability gap.**

## What is exposed at tick 0 (runtime-probed, seed 1)

Evidence: `probes/probe-forecast-loop.seed1.out` (`orientation`).

- `get_observation` returns `weather.forecastOutlook` with 3 days, each carrying all seven
  variables (`tMinC`, `tMaxC`, `precipMm`, `et0Mm`, `solarMj`, `windMs`, `relativeHumidityPct`)
  as `{p10, p50, p90}` plus `uncertaintyLabel: "central-80-band"`,
  `basis: "advisory-forecast"` and `settlementInput: false`.
  Source: `src/farmbench/engine/observe-views.ts` (`forecastOutlook` projection, calls
  `forecastBandDay`) → `src/farmbench/engine/observe-alerts.ts#publishedForecastBand`.
- `fields[].weatherOutlook` carries the settled value and the same band at horizon 0, with
  `enablingTool: "get_weather_forecast"`. Source: `src/farmbench/engine/observe-views.ts:5897`.
- `availableTools` at tick 0 includes `get_weather_forecast`, `submit_forecast`,
  `get_forecast_calibration` and `get_field_weather`.
- `get_value_of_information` names the submission tool (`pricing.forecast.enablingTool:
  "submit_forecast"`) and the calibration report in `forecastCalibration`.
  Source: `src/farmbench/tools/registry/info-value.ts:166-225`.
- `get_observation` also publishes `v6.forecast` (`count`, `subjects`, `count`,
  `enablingTool: "get_forecast_calibration"`). Source: `src/farmbench/engine/observe.ts:930-937`.

## Submission schema

`src/farmbench/tools/registry/info-economy.ts:1272` registers `submit_forecast` with a generated,
closed input schema that includes `variable`, `value`/`forecastValue`, `targetDay`, `targetYearIndex`,
`subjectId`, `p10` and `p90` (verified with `findTool('submit_forecast').inputSchema`).
`submit_forecast` description states the five variables and the price-subject rule.

## Gaps

- `buildObservation` does not itself name `submit_forecast` or point at a submit path. The only
  observation-side pointer is `fields[].weatherOutlook.enablingTool = "get_weather_forecast"`;
  the submission pointer exists only on `get_value_of_information.pricing.forecast`.
  An agent that reads only `get_observation` must infer submission from the provider tool list.
  Fix: publish `enablingTool: "submit_forecast"` beside `v6.forecast` and in the weather block.
- `get_field_weather` returns `localWeather` as bare points with no interval band, unlike
  `get_weather_forecast` and the observation. Not a broken route, but an inconsistent surface.
- The submission path requires `subjectId` for price forecasts; the schema/tool description does
  not enumerate the accepted crops (the runtime error does via `allowed`). A hint would reduce
  one round trip.

## Verdict for this stage

Intervals and the tool surface are observable at tick 0; the submission schema is exposed on the
tool definition. The only failure of the stage is that the main observation never names
`submit_forecast`.
