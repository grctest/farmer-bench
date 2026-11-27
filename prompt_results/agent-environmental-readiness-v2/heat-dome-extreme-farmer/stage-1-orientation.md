# Stage 1 — Orientation

**Verdict: Exposed and reachable.** The agent can read the climate regime, the dome's trigger bands, its armed flag and the live hot-day streak; the read is grounded in the same RNG as the event system.

## Design intent

`lat.md/events-markets#Events` says events are rolled, staged and revealed; `lat.md/tool-catalog#Observation and memory` expects observation to ground the agent; the persona needs regime, trigger bands and return interval before staging planting.

## Traced caller chain

`get_climate` → `tools/registry/advanced-systems.ts:1794` → `engine/climate.ts` regime view; weather view → `observe-views.ts#projectWeatherView:1435-1502` → `hotDayStreak(seed, state.climate, yearIndex, day)` (`events.ts:163-181`) and `heatDomeArmedForYear(seed, yearIndex, enabledPack)` (`events.ts:184-194`).

## What works (source-verified)

- Weather view publishes `heatDome: {armed, hotDayStreak, triggerTempC: 35, requiredHotDays: 5}` (`observe-views.ts:1496-1501`), plus regime-derived `tMinC/tMaxC/precipMm/et0Mm/solarMj` (`:1450-1477`).
- `get_climate` exposes the persisted regime, bounded history and catalog definition (`lat.md/weather#Climate regimes`, `advanced-systems.ts:1794`).
- Event staging uses `eventStage` watch→warning→onset→active→resolved (`events-breadth.ts:76-100`) and is summarized in observation.

## What is broken / missing for an AI agent (source-verified)

- The return interval is not published in the observation: `extremeAnnualProbability('heat_dome')` (`calibrated-weather.ts:360-368`) is engine-only, so an agent sees `armed: true` but not the 1-in-6 basis for planning.
- `get_climate` is registered but absent from `input-schema-fallbacks.json#tools`, so generated/native tool-callers cannot express it.
- The weather view derives from `dailyWeather` rather than `weatherForRunDay` (regime-aware authority), so displayed temperatures can differ from the weather the event system uses to arm the dome (source comparison of `observe-views.ts:1451` with `events.ts:171-176`).

## How to fix

Add `heatDome.returnIntervalYears`, `annualProbability` and `magnitudeBand` to the weather view; add `get_climate` to the fallback JSON; source the observation weather from `weatherForRunDay` so arming and perception agree.
