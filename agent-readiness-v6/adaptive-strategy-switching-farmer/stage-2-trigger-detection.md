# Stage 2 — Trigger detection

Stage verdict: Partially functional — weather/market/program/loss signals exist with dated information and `get_events` staging, but observation alerts surface events only on their onset day.

## Scope

Follow a signal into a decision while the planting/insurance/lease/response window is open; forecast confidence, event lifecycle, and rejection recovery.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/events.ts#eventsToolEntries`, `src/farmbench/tools/registry/observe.ts#observeToolEntries` (`get_weather_forecast`), `src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries` (`get_climate`), `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` | source-verified |
| Provider schema / fallback / aliases | `action`/`view` aliases; `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeToolCore` | source-verified |
| Handler | `get_events summary` calls `summarizeEventBreadth(state.events, state.clock.ticks)` and reports onset/active stages | source-verified |
| Engine mutation | none for reads | source-verified |
| Scheduler / Night caller | event lifecycle advanced by canonical tick | source-verified |
| Persisted state / invariants | event records with start/expiry ticks | source-verified |
| Observation | `src/farmbench/engine/observe-alerts.ts#previousDayResult` filters events to the previous day; `src/farmbench/engine/observe.ts#buildObservation` | source-verified |
| Ledger / NAV / scoring | n/a for trigger reads | source-verified |

## Positive path

An agent that calls `get_events action=summary` sees staged, active, and magnitude-breadth data for a multi-day event and can pivot while the window is open; forecasts are dated with confidence bands.

## Negative / guard path

`Observation.alerts` derived from `previousDayResult` include events only on the morning after onset; a later-day pivot driven solely by observation alerts may miss the window. `get_events summary` mitigates but does not change the observation slice.

## Source citations

- `src/farmbench/tools/registry/events.ts#eventsToolEntries`
- `src/farmbench/engine/observe-alerts.ts#previousDayResult`
- `src/farmbench/engine/events-breadth.ts#summarizeEventBreadth`

## Findings

- **F15-03 (Low)** — `src/farmbench/engine/observe-alerts.ts#previousDayResult` exposes events at onset only; see findings-and-fixes.md.
