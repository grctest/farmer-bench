# Stage 1 — Orientation

**Exposed and reachable; mostly functional.** The agent can read soil water, recent rain, ET0 and a live stage/ET-deficit factor, but explicit ET-deficit millimetres, a water-stress scalar and a forward dry-spell outlook are not published.

## Design intent

`lat.md/tool-catalog.md#Observation and memory` and `lat.md/weather.md#Field weather` expect field-local weather and soil reads to ground decisions; the persona wants soil water, recent rainfall, ET demand and the forecast dry spell before yield is lost.

## What works

- `get_field_status` is registered (`tools/registry/observability.ts:181-190`) and `get_soil_report` / `get_weather_forecast` are registered (`observe.ts`, `lat.md/tool-catalog.md#Observation and memory`).
- `FieldObservation` exposes `soilWaterMm`, `soilTemperatureC`, `waterFilledPoreSpace`, `rainMmLast24h`, `rainMmLast48h`, `seasonPrecipMm`, `amesAnchorGapMm` and the weather view carries `et0Mm` and `precipMm` (`observe.ts:124-192,904-931`; `observe-views.ts:1218-1229,1000-1008`).
- When a Ky stage is active, telemetry publishes `waterStressKyStage` and `etDeficitFactor` (`agronomy.ts:1150-1182`, `observe-views.ts:1298-1303`), and `environmentalReadinessAlerts` emits a `crop:water_stress:<fieldId>` alert with `enablingTool: 'get_soil_report'` when the factor drops below 0.85 (`observe-alerts.ts:868-879`).
- `get_climate` (`registry/advanced-systems.ts:1667-1698`) and `buildObservation.climate` (`observe.ts:932-942`) expose the year-zero climate regime and enabled extreme pack, which drives multi-year drought severity.

## What is broken / missing for an AI agent

- No `waterStress`, `etActualMm`, `etPotentialMm` or `etDeficitMm` fields in `FieldObservation`; only the multiplied `etDeficitFactor` and the stage label are visible, so the agent cannot size the deficit in water units or distinguish heat-driven from supply-driven demand.
- Weather forecast is capped at seven days (`registry/observe.ts:421-441`), so there is no season-scale dry-spell outlook for deciding stand size at planting; the climate regime gives only a coarse drought/wet/neutral label.
- `get_climate` is registered but absent from `input-schema-fallbacks.json`, so native tool-callers cannot express it through the generated schema.
- The water-stress alert says "check irrigation" even for a deliberately rainfed strategy (`observe-alerts.ts:876`); there is no rainfed-specific message or enabling tool for sizing/planting.

## How to fix

Add `waterStress`, `etActualMm`, `etPotentialMm`, `etDeficitMm` and `waterStressKyStage` to `FieldObservation` and populate them from the flux already computed at `agronomy.ts:1138-1149`. Add a `stageWaterRisk()` alert that names the sensitive stage and an `enablingTool` for a moisture-aware planting/sizing read. Register or schema-expose a dry-spell outlook (longer-horizon than the 7-day forecast) and add `get_climate` to the fallback JSON.

Citations: [[lat.md/tool-catalog#Observation and memory]], [[lat.md/weather#Field weather]], [[lat.md/tool-domains#Schema fallbacks]].
