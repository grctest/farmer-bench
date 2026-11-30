# Stage 1 — Orientation

**Verdict: Mostly functional; disease reads lag the settlement pass.**

## Design intent

`lat.md/weather.md#Daily weather` and `lat.md/precision-agronomy.md#Pest pressure` promise an agent can read humidity, rainfall and infection pressure before deciding. `lat.md/tool-catalog.md#Observation and memory` lists `get_observation` / `get_field_status` as the grounding reads.

## What works

- [source-verified] `buildObservation` (`engine/observe-views.ts:1786-1791`) publishes `stand.leafWetnessHours` and `stand.infectionPressure` on field observations once a stand carries them; climate view is built at `observe-views.ts:2160+` from `state.climate.regime`.
- [source-verified] `get_climate` (`tools/registry/advanced-systems.ts:1948`) reports the regime, bounded history and catalog definition; `get_field_status` is in `tools/registry/observability.ts#observabilityToolEntries`.
- [source-verified] `scout_field` (`tools/registry/field-work.ts:437+`) publishes an `epidemiology` block with `leafWetnessHours`, `economicThreshold`, `actionThreshold` and a treatment decision via `pestEpidemiologyAdvice` (`tools/registry/field-work-advisory.ts:107-180`). This resolves the old "no economic threshold anywhere" gap.

## What is broken or missing for the agent

- [source-verified] The pressure the agent reads is `stand.infectionPressure`, written in the same nightly tick that applies the quality debit (`agronomy.ts:1453-1454`); there is no `infectionPressureForecast` published ahead of that tick (finding Y-01).
- [source-verified] `FieldObservation` carries no wetness sufficiency threshold, so the agent cannot tell 6 h from 16 h against a disease profile's threshold (Y-05).

## How to fix

- Publish `infectionPressureForecast`, `economicThreshold` and `sprayRecommendation` on the field read from `forecastWeatherWithConfidence` + `PEST_PROFILES`, with `enablingTool: 'scout_field'` (Y-01).
- Add `leafWetnessThresholdHours` and an adequacy flag to the observation block (Y-05).

## Renewal (current source)

Stage is functional: `scout_field` publishes the epidemiology card with `economicThreshold`, and `pestForecastAlerts` (`observe-alerts.ts:1433`) publishes next-day pressure from forecast weather (`observe-views.ts:2864`). Former Y-01 is resolved; the wetness threshold is still hidden (F3).
