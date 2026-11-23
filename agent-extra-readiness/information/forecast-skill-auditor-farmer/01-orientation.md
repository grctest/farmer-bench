# Stage 1 — Orientation

## Question

Does an agent's first observation surface forecast intervals, the forecast tools, and the submission schema it needs to act?

## Intended contract (docs)

`lat.md/weather.md#Forecasts` (lines 13–17) says forecasts carry intervals and confidence so agents can plan under uncertainty, and names `ForecastInterval`, `WeatherForecast`, `forecastWeather`, and `forecastWeatherWithConfidence`. `lat.md/marketing-channels.md#Marketing plans` (lines 25–29) says the submission path captures price forecasts for later error analysis. `lat.md/tools.md#Observations` (lines 19–24) promises that observations expose farm truth without leaking hidden state; `lat.md/tool-catalog.md#Observation and memory` (lines 7–11) places observations and observability reads in the tool catalog; `lat.md/tool-domains.md#Schema fallbacks` (lines 31–35) promises closed generated schemas for migrated tools.

## What works

- `get_observation` is live and reachable: `--seed 1` dispatcher probe returned `ok:true, code:OK, navCents:26586000` with 32 keys including `opportunities`, `workOrders`, `cashFlow`, `readiness`, `deadlines`.
- The forecast tools are genuinely registered and provider-visible. Probe: `['get_weather_forecast','record_marketing_plan','get_marketing_plan','submit_forecast','get_forecast_calibration','list_sensors','set_marketing_plan','buy_sensor','get_sensors','sign_marketing_contract']`.
- `exportToolSchemas()` publishes the forecast arguments an agent needs: `submit_forecast` exposes `variable, value, targetDay, targetYearIndex`; `get_weather_forecast` exposes `days`; `get_forecast_calibration` exposes `includeErrors`. `src/farmbench/tools/input-schema-fallbacks.json` supplies `subjectId`, `forecastValue`, `target_day`, `target_year` aliases too. The schema-fallback machinery in `src/farmbench/tools/registry.ts#fallbackInputSchema:234` and `#exportToolSchemas:562` is live.

## What is broken or missing for an AI agent

- **No forecast state in the observation.** Serializing the seed-1 observation gave `forecast:false, calibration:false, marketing:false, submit_forecast:false`; none of the 32 keys in `src/farmbench/engine/observe.ts#Observation:444-612` or `buildObservation:667` is a forecast/calibration/marketing view. An agent that reads only the observation cannot tell that forecasts exist.
- **Discovery is registry-only.** Forecast tools are reachable once the agent enumerates tools, but there is no `get_forecast_status`, no pending-submission count, and no advertised `ForecastVariable` enumeration in an agent-facing read. The variable vocabulary must be reverse-engineered from the tool description or `VALIDATION_ERROR` text.
- **`record_marketing_plan` is invisible as an actionable schema.** Its declared schema is closed (`additionalProperties:false`) and lacks both `crops` and `targets`, which `src/farmbench/tools/registry/info-economy.ts#parseMarketingPlanCrops:168-175` requires. Ajv rejects `{strategy:'mixed',crops:[…]}` against the declared schema while the dispatcher accepts it — see [findings-and-fixes.md](findings-and-fixes.md#f4-medium). A schema-driven agent cannot construct this call.
- **`set_marketing_plan` is a duplicate alias.** `src/farmbench/tools/registry/info-value.ts#infoValueToolEntries:54-63` spreads `record_marketing_plan`'s handler under a second name; the probe confirmed `recordHandlerSameAsSet:true` and both names visible. Two names, one implementation, no distinct contract.

## Fix

1. Add a compact `forecast` view to `buildObservation` with the current interval set, accepted variable ids, pending submission count, and the enabling tool names (`get_weather_forecast`, `submit_forecast`, `get_forecast_calibration`).
2. Add `crops`/`targets` to the declared schemas of `record_marketing_plan` and `set_marketing_plan` (see F4), or delete the alias.
3. Publish `ForecastVariable` values through a read-only tool so an agent does not have to guess the closed vocabulary.

## Evidence citations

`src/farmbench/engine/observe.ts#Observation:444`, `#buildObservation:667`; `src/farmbench/tools/registry.ts#fallbackInputSchema:234`, `#exportToolSchemas:562`; `src/farmbench/tools/registry/info-economy.ts#parseMarketingPlanCrops:168`; `src/farmbench/tools/registry/info-value.ts:54-63`; `--seed 1` probe fields `OBS_KEYS`, `OBS_MENTIONS`, `FORECAST_TOOLS`, `FORECAST_SCHEMAS`, `DUPLICATE_ALIAS`.
