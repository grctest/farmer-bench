# Stage 1 — Orientation

The agent needs to see the active climate regime, the dome's trigger bands and return interval, a multi-day temperature outlook, and the current field/crop state before choosing a planting window. The basic read tools work, but every dome-specific fact the persona is supposed to use is absent from the observation surface, and the regime is structurally null in the scored year.

## What works

- `get_field_status` is registered in `observabilityToolEntries` (`src/farmbench/tools/registry/observability.ts:91-127,1238`) and returns field acres, trafficability, soil water, soil temperature, GDD, and crop `id`/`stage` (`:158-182`). The `FieldObservation` shape is `src/farmbench/engine/observe.ts:172-190`, built by `buildObservation` (`:667`). [[lat.md/tool-catalog#Tool catalog#Observation and memory]] [[lat.md/crops#Crops and soil#Soil]]
- `get_weather_forecast` is a live read-only tool (`src/farmbench/tools/registry/observe.ts:412-417`) returning 1–7 day point forecasts with central-80% intervals from `forecastWeatherWithConfidence` ([[lat.md/weather#Weather and climate#Forecasts]]); the fallback schema exposes `days` and `field_id` (`input-schema-fallbacks.json`, `tools.get_weather_forecast`).
- `get_events` / `get_events_summary` are registered for every phase (`src/farmbench/tools/registry/events.ts:18-91`), returning recorded events with `eventStage` and magnitude rows from `summarizeEventBreadth`. `buildObservation` also publishes active events as `kind:'event'` alerts (`observe.ts:881-892`).
- `get_climate` is registered and read-only (`src/farmbench/tools/registry/advanced-systems.ts:1614-1645`) and returns active regime, bounded history, catalog definition, and last update.

## What is broken or missing for an AI agent

- **The regime is null for the entire scored year.** `climateRegimeForYear` returns `'neutral'` at `yearIndex === 0` (`weather.ts:402-410`) and `advanceClimateState` refuses to roll a regime in year zero (`:554-568`). `get_climate`'s own description says it "Returns an empty regime when the run is still in neutral year zero" (`advanced-systems.ts:1623`), and its payload is `regime:null, definition:null` (`:1635-1641`). The `climate-heat` catalog definition (0.08 annual probability, +2.5 °C, `catalog/data/climate/regimes.json:49-63`) is never active in a 365-day run, so "stage planting when the regime allows" has no regime to read.
- **No dome outlook is published anywhere.** `CALIBRATED_EXTREMES` (`calibrated-weather.ts:232-306`) carries `trigger`, `returnIntervalYears`, and `severityBands`, but no tool imports it; `get_field_status` (observability.ts:158-182) and `FieldObservation` (observe.ts:172-190) have no temperature, heat, trigger, or band fields, and `buildObservation`'s alerts (`:885-944`) contain event names/severities only. [[lat.md/tool-domains#Tool domains#Schema fallbacks]] describes the provider-facing surface assembly; none of it exposes these bands.
- **Forecast horizon is too short for season staging.** `get_weather_forecast` rejects `days > 7` (`tools/registry/observe.ts:420-431`), so a July dome cannot be anticipated from a spring planting decision through the tool surface.
- **Event staging is retroactive.** A `heat_wave` record is created with `startTick` at the trigger tick (`events.ts:127-141`); `eventStage` computes reveal at 25% and warning at 10% of duration before that (`events-breadth.ts:64-88`), but the event does not exist in state until onset. There is no watch/warning window in which the agent could act.
- No enabling tool or opportunity labels a heat response: `profit-opportunities.ts` and `profitLeversToolEntries` contain no heat/dome entry.

## How to fix

- Expose a read-only `get_extreme_outlook` tool backed by `CALIBRATED_EXTREMES` and `extremeAnnualProbability`, returning the dome id, trigger band, return interval, severity bands, and active pack status; add it to `eventsToolEntries` and to `input-schema-fallbacks.json`.
- Add `forecastHotDaysNext7`, `domeTriggerMet`, `domeReturnIntervalYears`, and `heatOpportunityWindow` to `FieldObservation`/`buildObservation` so the agent sees an actionable signal before impact, with an `enablingTool` pointing at a real heat action.
- Make `climateRegimeForYear` and `advanceClimateState` able to roll a regime in year zero behind an explicit opt-in flag (keeping default goldens neutral), or publish a season-scale dome outlook independent of the multi-year regime clock; extend forecasts beyond 7 days for the outlook-only read.
- Create event records at reveal tick (not onset) in `createEventSystem` so `eventStage`'s watch/warning phases are genuinely observable.

## Evidence

Source-verified: `calibrated-weather.ts:232-325`; `weather.ts:402-410,554-568`; `advanced-systems.ts:1614-1645`; `observability.ts:91-127,158-182,1238`; `observe.ts:172-190,667,881-892`; `tools/registry/observe.ts:412-431`; `tools/registry/events.ts:18-91`; `events.ts:127-141`; `events-breadth.ts:64-88`; `input-schema-fallbacks.json`. Runtime dispatcher probe unavailable (environment EIO), see folder README.
