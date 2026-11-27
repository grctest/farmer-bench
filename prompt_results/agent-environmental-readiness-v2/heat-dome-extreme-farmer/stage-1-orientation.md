# Stage 1 — Orientation

**Exposed, reachable and functional.** The agent sees the regime, the dome trigger bands and return interval through both `buildObservation` and a dedicated `get_extreme_outlook` tool.

## Design intent

`lat.md/events-markets.md#Events` and `lat.md/weather.md#Climate regimes` expect event and regime reads; `lat.md/tool-catalog.md#Info, compliance, and systems` lists the events group. The persona wants regime, dome trigger bands and return interval before impact.

## What works

- `get_climate` is registered (`registry/advanced-systems.ts:1667-1698`) and `buildObservation` publishes `climate.regime` plus `climate.enabledExtremePack` (`observe.ts:932-942`); the year-zero regime is now a real catalog-backed draw rather than forced `neutral` (`weather.ts#climateRegimeForYear:710-740`, `#advanceClimateState:890-934`).
- `buildObservationContext` computes `heatDomeArmed` via `heatDomeArmedForYear` and `hotDayStreak` and publishes `weather.heatDome = { armed, hotDayStreak, triggerTempC, requiredHotDays }` (`observe-views.ts:989-1051`; `observe.ts:925-930`).
- `get_extreme_outlook` (`registry/events.ts:91-144`) returns `enabled`, `armedThisYear`, `triggerTempC`, `requiredHotDays`, `minDurationTicks`, `hotDayStreak`, `annualProbability` and `pollinationLossPerDayPct` from `CALIBRATED_EXTREMES`; `get_disaster_campaign` exposes compound factor and schedule (`:145-198`).
- `get_events` / `get_events_summary` are registered (`lat.md/tool-catalog.md#Info, compliance, and systems`); `environmentalReadinessAlerts` surfaces active events (`observe-views.ts:1676-1686`).

## What is broken / missing for an AI agent

- `get_climate` is absent from `input-schema-fallbacks.json`, so native tool-callers cannot express it through the generated schema; `get_extreme_outlook` is present but its JSON args are `['action','fieldId','field_id']` with no `eventId`, even though the handler reads `eventId` (`registry/events.ts:103`).
- `get_weather_forecast` caps at 7 days (`registry/observe.ts:421-441`); the dome's 1-in-6 armed flag and regime give seasonal risk, but not a day-specific multi-day heat outlook.
- `get_climate`'s description still says "empty regime when the run is still in neutral year zero" (`registry/advanced-systems.ts:1675-1677`) although behavior now reports a real regime — a misleading agent-facing contract.

## How to fix

Add `get_climate` to `input-schema-fallbacks.json`, add `eventId` to `get_extreme_outlook`'s fallback keys, and correct the tool description. Optionally expose a longer-horizon heat outlook derived from `forecastWeather`/regime severity so the agent can schedule planting around a projected dome window.

Citations: [[lat.md/events-markets#Events]], [[lat.md/weather#Climate regimes]], [[lat.md/tool-domains#Schema fallbacks]].
