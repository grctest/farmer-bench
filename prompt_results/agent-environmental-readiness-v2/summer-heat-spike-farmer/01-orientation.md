# Stage 1 — Orientation: can the agent see the spike coming?

**Question (prompt §3.1):** does the climate readout disclose the probability and band of a spike before the hot day?

**Answer: PARTIAL.** A static probability/band is published on the observation weather view, but the tool that the band advertises as its enabling tool forecasts *pre-spike, pre-regime* weather, so it cannot reveal an impending spike. Two livestock heat-window alert producers are worse: they use a placeholder seed.

## What works (source-verified)

- `src/farmbench/engine/observe-views.ts#projectWeatherView` publishes a `spikeProbabilityBand` with `probabilityPct`, `minUpliftC`, `maxUpliftC`, `activeMonths`, `basis` and `enablingTool` (`observe-views.ts:2336–2344`), and a `heatDome` readout (`armed`, `hotDayStreak`, `triggerTempC`, `requiredHotDays`) at `:2330–2335`. The same band is attached to the herd-care/forage view at `:1070–1078`.
- The weather view is built from `weatherForStateRead` in `src/farmbench/engine/observe-views.ts#buildObservationContext` (`:4501–4507`), so **today's** `tMaxC/tMinC` shown to the agent *does* include the realised uplift.
- `get_observation` is phase `'*'` (`lat.md/tool-catalog.md#Observation and memory`), so the band is available before the hot day and in every phase. `get_climate` (`src/farmbench/tools/registry/advanced-systems.ts:2881–2912`) exposes the active regime, bounded history and catalog definition, but **not** the spike band — the band lives on the observation view, not the climate tool.
- The published numbers match the engine constants: 5%, +5…+9 °C, months 6–8 (`weather.ts#HEAT_SPIKE_PROBABILITY`, `#HEAT_SPIKE_MIN_UPLIFT_C`, `#HEAT_SPIKE_MAX_UPLIFT_C` at `weather.ts:263–267`; `heatSpikeUpliftC` at `:1374–1385`).

## What is broken / missing for an AI agent

1. **The advertised enabling tool cannot see the spike (H1).** `spikeProbabilityBand.enablingTool` is `get_weather_forecast` (`observe-views.ts:1077, 2343`). `get_weather_forecast` (`src/farmbench/tools/registry/observe.ts:497–560`) calls `forecastWeatherWithConfidence(seed, targetDay, horizonDays, state.clock.day)` with **no field options**. In `src/farmbench/engine/weather.ts#forecastWeather` (`:635–656`) that selects `dailyWeather(seed, targetDay)` at `:648`, which returns the baseline seasonal draw — `applyClimateRegime`/`applyClimateRegimeState` (and therefore `heatSpikeUpliftC` and the regime temperature delta) are never applied. A `heat` regime year (+4 °C) and a +5…+9 °C spike day are equally invisible to the 1–7 day forecast. The band is correct; the tool offered to act on it is not.
   - Nuance: `forecastWeather` *would* route through `weatherForField` → `weatherForRunDay` → `weatherForStateRead` if a `fieldId` or `climateCatalog` were supplied (`weather.ts:636–656`, `weatherForField:991–1017`), and that path does include the spike. No public forecast caller supplies them.
2. **Two heat-window alerts use a placeholder seed and pre-spike truth (M5).** The layer alert (`observe-alerts.ts:1728–1733`) and the feedlot alert (`:1757–1762`) call `forecastWeatherWithConfidence('farmbench', …)` — a literal seed, no climate state — so they forecast unrelated weather and cannot anticipate the run's spike. By contrast the broiler alert at `:3108–3114` correctly calls `weatherForRunDay({ seed, climate: state.climate, … })`, which includes the spike. The three alert families disagree about what "forecast" means.
3. **Band fidelity (M2).** The band publishes only the maximum-temperature uplift; the draw also adds `heatSpikeC * 0.4` to the minimum (`weather.ts:1436–1437`, `:1975–1976`) and that 40% share is not disclosed. `basis` says the draw lives in `weather.ts#dailyWeather`, but it actually lives in `heatSpikeUpliftC` (`:1374`). `observe-views.ts:677–679` hard-codes `HEAT_SPIKE_PUBLISHED_*` literals instead of importing the engine constants.
4. **Doc drift (L3).** `lat.md/weather.md:13` says `HEAT_DOME_REQUIRED_HOT_DAYS` is "1 day"; `src/farmbench/engine/events.ts#HEAT_DOME_REQUIRED_HOT_DAYS` is `5` (`:534`). The agent-facing `heatDome.requiredHotDays` correctly reports `5`, so code is internally consistent — the doc is stale. Heat dome is out of this lens's scope, so this is informational.

## Fix (exact symbols)

- **H1:** in `src/farmbench/tools/registry/observe.ts#get_weather_forecast` (`:555`) and in `src/farmbench/engine/weather.ts#forecastWeather`, resolve truth through `weatherForStateRead`/`weatherForRunDay` with `seed`, `climate: state.climate`, `yearIndex: state.clock.yearIndex`, and (for settlement-facing reads) `events`/`tick`, instead of bare `dailyWeather`. If day-level spike prediction must stay deliberately unobservable, change `spikeProbabilityBand.enablingTool` in `observe-views.ts:1077, 2343` to the observation/climate read and state explicitly in `basis` that only the *band*, not the day, is disclosed.
- **M5:** replace the `'farmbench'` literals at `observe-alerts.ts:1729, 1758` with the run seed (or `systemSeed(state)`) and pass `climate: state.climate`, `yearIndex: clock.yearIndex`; preferably use the same `weatherForRunDay` seam as the broiler alert at `:3108`.
- **M2:** in `observe-views.ts`, import `HEAT_SPIKE_PROBABILITY`, `HEAT_SPIKE_MIN_UPLIFT_C`, `HEAT_SPIKE_MAX_UPLIFT_C` from `weather.ts`, derive `probabilityPct`/`minUpliftC`/`maxUpliftC`, add a `minUpliftShare` (0.4) field, and correct `basis` to `weather.ts#heatSpikeUpliftC`.
- **L3:** update `lat.md/weather.md:13` to say `HEAT_DOME_REQUIRED_HOT_DAYS = 5` (doc-only; this audit does not modify docs).

## Docs / source cited

`lat.md/weather.md#Daily weather`, `#Climate regimes`, `#Forecasts`; `lat.md/tools.md#Agent tools#Observations`; `lat.md/tool-catalog.md#Observation and memory`; `lat.md/providers.md#Fidelity and perturbation`; `src/farmbench/engine/weather.ts:263–267, 635–656, 991–1017, 1374–1385, 4501–4507 (observe-views)`; `src/farmbench/engine/observe-views.ts:1070–1078, 2330–2344, 4494–4507`; `src/farmbench/engine/observe-alerts.ts:1723–1776, 3102–3128, 4631`; `src/farmbench/tools/registry/observe.ts:497–560`; `src/farmbench/tools/registry/advanced-systems.ts:2881–2912`; `src/farmbench/engine/events.ts:526–558`.
