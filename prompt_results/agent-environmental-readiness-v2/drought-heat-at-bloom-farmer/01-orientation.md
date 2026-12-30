# 01 — Orientation

## Scope

`get_apiary_quality`, `get_field_status`, observation alerts; can the agent
see the climate regime, drought state, and heat forecasts before committing
hives?

## What works

- **Climate regime readout exists.** `get_climate`
  (`src/farmbench/tools/registry/advanced-systems.ts:3008`) returns the active
  persisted regime (kind, severity, end day), bounded history and matching
  catalog definition. On seed 1 after one phase tick it returns
  `climate-normal` / `neutral`, severity 0.775. Documented in
  `lat.md/weather.md#Climate regimes`.
- **Heat-dome outlook exists.** `get_extreme_outlook`
  (`src/farmbench/tools/registry/events.ts:100`) returns the dome annual
  probability (0.1667), trigger temp (32 °C), required hot-day streak (5),
  armed-this-year status, the current `hotDayStreak`, and min duration. The
  `HEAT_DOME_REQUIRED_HOT_DAYS` split is live
  (`src/farmbench/engine/events.ts:534`).
- **Apiary quality readout exists.** `get_apiary_quality`
  (`src/farmbench/tools/registry/foundation.ts:200,832`) returns per-colony
  health, honey, `forageIndex`, `forageGates`, `inBloom`, `droughtSeverity`,
  water and contract state; `apiaryObservationProjection`
  (`src/farmbench/engine/apiary-quality.ts:1327`) is the shared projection.
- **Observation alerts surface the raw event.** An active `drought` event
  produces `event:EV-0-armed-drought-…` in `buildObservation(...).alerts`
  (`src/farmbench/engine/observe.ts:5509`), and the heat dome produces a
  `Heat dome` alert. `get_field_status` returns soil/weather/stand state.
- **Forecasts exist for gaps.** `weatherForRunDay` and the forecast band helpers
  (`src/farmbench/engine/weather.ts`) can express a 0–7 day outlook through
  the observation/field views; `lat.md/weather.md#Forecasts` documents the
  p10/p50/p90 band.

## What is broken or missing for an AI agent

1. **No regime before the first tick.** On the opening morning
   (`--seed 1`, day 1 morning), `get_climate` returns `regime: null` and an
   empty history because the climate system only runs at the first phase end.
   The agent cannot see the season's climate regime before committing capital
   to hives. Evidence: runtime-probed (`get_climate` → `{"regime":null}`).
2. **`get_extreme_outlook` rejects its own documented arguments.**
   The handler reads `eventId` and `includeDeclaredTrigger`, but the generated
   fallback schema in `src/farmbench/tools/input-schema-fallbacks.json` only
   admits `action`, `fieldId`, `field_id`. Calling with either argument returns
   `VALIDATION_ERROR: must NOT have additional properties`, so the declared
   35 °C × 5-day trigger and `liveBand` metadata promised by
   `lat.md/weather.md#Daily weather` are unreachable. Evidence: runtime-probed.
3. **No pre-loss drought/nectar alert.** `apiaryAlerts`
   (`src/farmbench/engine/bees.ts:943`) has no drought or forage-dearth branch
   until `forageDearthTicks > 28`; `environmentalReadinessAlerts`
   (`src/farmbench/engine/observe-alerts.ts:1399`) has no drought/nectar alert;
   the apiary bloom alert is calendar-based (`apiaryBloomActive(clock.day)`).
   The only drought signal in the observation is the raw `Drought` event notice,
   which arrives on the first active tick and does not tell the agent that
   nectar will be desiccated, what the severity is, or which tool to use.
   Evidence: runtime-probed (`buildObservation` during an active drought showed
   only `event:EV-0-armed-drought-99`).
4. **Heat forecasts do not reach the apiary or the observation weather.**
   `projectApiaryBlocks` (`src/farmbench/engine/observe-views.ts:6674`) and
   `buildObservationContext`'s `todayWeather` call
   `weatherForStateRead` without `events`/`tick`, so an active heat dome's
   `tMaxUpliftC` is invisible (observation showed 31.9 °C while settlement
   resolved 40.9 °C). `createApiarySystem` also calls `weatherForRunDay` without
   `events` (`src/farmbench/engine/bees.ts:1169`). Evidence: runtime-probed.
5. **`get_field_status` has no drought or heat fields.** Filtering its top-level
   keys for `heat|drought|weather` returned none; drought severity is only
   exposed on the water service view and `get_apiary_quality`, not on the field
   record an agent inspects before planting or siting hives. Evidence:
   runtime-probed.
6. **The climate regime cannot be selected.** `get_climate` is read-only and no
   registry entry exposes a regime setter (`rg "climate" src/farmbench/tools/registry`
   finds no setter). See [02-regime-application.md](02-regime-application.md).

## How the agent actually behaves here

At day 1 the agent can see the field soil, no colonies yet, and a `null`
climate. It must `manage_bees action=establish` blind to the year's regime.
Once the first tick passes, the regime is readable, but the only drought
signal is the raw event; the agent is not told the nectar consequence or the
enabling tool.

## Fixes

- Resolve/publish `state.climate.regime` when the run is created (or fall back
  to `climateRegimeForYear` inside the `get_climate` handler) so the opening
  read is populated.
- Give `get_extreme_outlook` an explicit `inputSchema` with `eventId` and
  `includeDeclaredTrigger`, or add those keys to
  `src/farmbench/tools/input-schema-fallbacks.json`.
- Add a `drought_nectar` alert in `apiaryAlerts`/`environmentalReadinessAlerts`
  driven by `droughtSeverityForState` with `enablingTool: 'get_apiary_quality'`
  and `manage_bees action=feed/water`, and a pre-bloom heat alert driven by
  `forecastWeather` + the crop's `FLOWERING_HEAT_RULES` threshold.
- Pass `events: state.events, tick: clock.ticks` into the observation and
  apiary weather resolution so heat-dome uplift is visible before loss.
- Add `droughtSeverity` and `floweringHeatRisk` to `get_field_status`.

## References

- `lat.md/weather.md` — climate regimes, forecasts, work windows
- `lat.md/events-markets.md` — events and their published lifecycle
- `lat.md/livestock.md` — apiary readouts and contracts
- `lat.md/environmental-systems.md` — environmental readiness integration
- Source: `weather.ts`, `observe.ts`, `observe-views.ts`, `observe-alerts.ts`,
  `bees.ts`, `apiary-quality.ts`, `events.ts`, `registry/events.ts`
