# Stage 1 — Orientation

Can the agent, through public tools, see the climate regime, the heat-dome
trigger bands and its return interval **before** impact?

## Tools on offer

- `get_climate` (`src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries`)
  returns the active regime, bounded history and catalog definition. Regime
  kinds and their annual draw shares are documented in
  `lat.md/weather.md#Climate regimes` (`neutral 0.50, drought 0.12, wet 0.10,
  heat 0.08, cool 0.06, variable 0.04`).
- `get_extreme_outlook` (`src/farmbench/tools/registry/events.ts#eventsToolEntries`,
  order 5.05) returns `triggerTempC`, `requiredHotDays`, `minDurationTicks`,
  `hotDayStreak`, `annualProbability`, `pollinationLossPerDayPct`,
  `armedThisYear`, `enabled` and `triggered`, plus `declaredTrigger`,
  `triggerBasis`, `aspirational` and `liveBand` when
  `includeDeclaredTrigger: true`.
- `get_events` lists recorded events with a `stage` (`eventStage`).
- The observation view (`src/farmbench/engine/observe-views.ts#projectWeatherView`)
  exposes `heatDome: { armed, hotDayStreak, triggerTempC, requiredHotDays }`.

## What works

- The trigger band and return interval are readable: `heatDomeTriggerBand()`
  (`src/farmbench/engine/events.ts:539`) publishes `triggerTempC`, `minC`,
  `maxC`, `requiredHotDays`, and `extremeAnnualProbability('heat_dome')`
  (`src/farmbench/engine/calibrated-weather.ts:436`) returns `1/6` from the
  `{min: 6, max: 6}` return interval.
- `includeDeclaredTrigger` honestly discloses that the declared trigger is
  aspirational: `extremeTriggerBasis` (`calibrated-weather.ts:412`) returns
  `aspirational: true` and `liveTrigger.note = "July-only hot-day streak at
  32 C for 1 day, not the declared 35 C for 5 days"`.
- The agent can read the regime through `get_climate`, and the weather view
  reports the current hot-day streak (`hotDayStreak`, `events.ts:619`).

## What is broken or missing for an AI agent

- **The two orientation surfaces disagree on `armed`.** `get_extreme_outlook`
  resolves the pack as `state.climate?.enabledExtremePack ??
  state.runConfig?.enabledExtremePack ?? DEFAULT_ENABLED_EXTREME_PACK`
  (`registry/events.ts:117`), but `projectWeatherView` uses
  `state.climate?.enabledExtremePack ?? []` (`observe-views.ts:1700-1706`). When
  the climate record has no pack, the engine (which falls back to the full
  default pack at `events.ts:759`) can fire the dome while the observation says
  `armed: false`.
- **No forecast of the dome.** `get_weather_forecast` gives 0–7 day weather but
  nothing connects the dome's seeded arm (`heatDomeArmedForYear`) to a
  forecast window, so the agent cannot plan around the multi-day event in
  advance; it learns of it only from `get_events` after onset.
- **The published trigger misleads.** A planner reading `triggerTempC: 32` and
  `requiredHotDays: 1` sees a one-day trigger even though the persona (and the
  docs at `weather.md#Daily weather`) describe a multi-day dome.

## Fix

1. In `observe-views.ts:1700`, use the same fallback chain as the registry:
   `state.climate?.enabledExtremePack ?? state.runConfig?.enabledExtremePack ?? DEFAULT_ENABLED_EXTREME_PACK`.
2. Add a `heatDomeOutlook` field to `forecastWeather`/`get_weather_forecast`
   carrying `armedThisYear`, the triggering day if within the horizon, and the
   impact band, so orientation is prospective, not retrospective.
3. See finding H-01 for raising `HEAT_DOME_REQUIRED_HOT_DAYS` to a multi-day
   gate and H-03 for actually applying the dome's temperature uplift.
