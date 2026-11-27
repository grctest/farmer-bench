# Stage 1 — Orientation

**Exposed and reachable; partially functional.** The agent can read GDD/stage, predicted flowering day, hot-day count and a heat alert, but there is no heat-at-anthesis forecast or drydown/shatter outlook before the loss is locked in.

## Design intent

`lat.md/crops.md#Planting timing and weather losses` expects stage timing and weather-loss factors to be legible; `lat.md/weather.md#Forecasts` expects skill-limited outlooks; `lat.md/tool-catalog.md#Observation and memory` defines the observation surface.

## What works

- `get_field_status` (`registry/observability.ts:181-190`), `get_weather_forecast` (`registry/observe.ts:421-441`) and `get_climate` (`registry/advanced-systems.ts:1667-1698`) are registered, phase-safe reads.
- `FieldObservation` exposes `gddAccrued`, `crop.stage`, `predictedFloweringDay`, `floweringHotDays`, `hailDamagePct`, `frostDamagePct`, plus weather `tMaxC` and a heat-dome block (`observe.ts:124-192,904-931`; `observe-views.ts:1000-1051,1292-1297`).
- `environmentalReadinessAlerts` emits `crop:flowering_heat:<fieldId>` once `floweringHotDays >= 2`, with the projected flowering day and `enablingTool: 'get_field_status'` (`observe-alerts.ts:846-857`).
- Weather forecast returns daily tMax intervals with confidence (`weather.ts#forecastWeatherWithConfidence:530-580`; `registry/observe.ts:484`), so near-term heat can be seen.

## What is broken / missing for an AI agent

- No `gddTarget`, `gddToFlowering`, `forecastMaxTempCAtFlowering`, `grainMoistureEstimatePct`, `shatterRiskPct` or `deathCause` in `FieldObservation`, despite `gddToFlowering`/`forecastMaxTempCAtFlowering` being accepted fallback keys (`input-schema-fallbacks.ts:115-117,583-585`).
- `get_weather_forecast` rejects `days > 7` (`registry/observe.ts:429-441`), so an agent planting in spring cannot see heat around a summer flowering window; `predictedFloweringDay` is known but cannot be paired with a long-range outlook.
- No shatter-risk alert source; `environmentalReadinessAlerts` covers heat but not drydown/shatter (`observe-alerts.ts:738-880`). Heat-killed stands show only `stage: 'failed'` — `deathCause: 'heat'` is written at `agronomy.ts:1130` but not observed.
- `get_climate` is registered but absent from `input-schema-fallbacks.json`.

## How to fix

Extend `FieldObservation` with `gddTarget`, `gddToFlowering`, `forecastMaxTempCAtFlowering`, `daysPastMaturity`, `grainMoistureEstimatePct`, `shatterRiskPct` and `deathCause`; populate them in `observe-views.ts:1267-1304` using `weatherForRunDay`/`forecastWeather` at the projected flowering day. Add `floweringHeatAlerts()` and `shatterAlerts()` with `enablingTool` values (`plant_field`, `plant_field replant:true`, `harvest_field`), and add `get_climate` to the fallback JSON.

Citations: [[lat.md/crops#Planting timing and weather losses]], [[lat.md/weather#Forecasts]], [[lat.md/tool-domains#Schema fallbacks]].
