# Stage 1 — Orientation

The agent first needs to see the current year's regime label and a catalog-backed outlook before committing to a crop plan. The read surface is half-healthy: `get_field_status` and `get_weather_forecast` are live and phase-safe, and `get_climate` is a real registered read that returns the regime plus its catalog definition — but the observation the agent receives each round contains no climate at all, and in a single scored year `get_climate` answers `regime: null` for all 365 days.

## What works

- `get_field_status` / `get_fields` expose `id`, `acres`, `trafficable`, `soilWaterMm`, `soilTemperatureC`, `gddAccrued`, and crop `id`/`stage` through `FieldObservation` (`src/farmbench/engine/observe.ts:172-187`) and `observabilityToolEntries` (`src/farmbench/tools/registry/observability.ts:94,1238`). [[lat.md/tool-catalog#Observation and memory]]
- `get_weather_forecast` is registered (`src/farmbench/tools/registry/observe.ts:412`) and returns `forecastWeatherWithConfidence` intervals; its fallback schema exposes `days`/`field_id` (`input-schema-fallbacks.json#tools.get_weather_forecast`). [[lat.md/weather#Forecasts]]
- `get_climate` is a registered, phase-`*`, read-only tool (`src/farmbench/tools/registry/advanced-systems.ts#climateTool:1614-1643`, included in `advancedSystemsToolEntries:1720`). It returns `regime`, bounded `history`, the matching catalog `definition` (looked up from `context.catalog.climate.regimes` at `:1629-1631`), and `lastUpdateYearIndex`/`lastUpdateDay`. [[lat.md/weather#Climate regimes]]
- The climate state seam exists on every farm (`src/farmbench/engine/state/types.ts:449-450`) with typed `ClimateRegimeState`/`ClimateState` (`src/farmbench/engine/state/advanced-systems-state.ts:235-257`) and invariants (`src/farmbench/engine/state/invariants-advanced-systems.ts:219,706-759`).

## What is broken or missing for an AI agent

- **The regime is null through the entire scored year.** `get_climate` returns `active ?? null` (`advanced-systems.ts:1636`) and its own description says "Returns an empty regime when the run is still in neutral year zero" (`:1623`). `advanceClimateState` short-circuits `if (clock.yearIndex === 0 && active === undefined) return climate;` (`src/farmbench/engine/weather.ts:568`), and `SEASON_HORIZON_DAYS = DAYS_PER_CROP_YEAR` (`src/farmbench/season/manager.ts:8`) makes the scored run one crop year. `advancePhase` only increments `yearIndex` when rolling off day 365 (`clock.ts:125-130`), so a regime can appear only on the last boundary tick, after which no day is simulated. Orientation therefore cannot show a regime the agent can plan around.
- **`buildObservation` is climate-blind.** A source search of `src/farmbench/engine/observe.ts` for `climate|regime|outlook` returns only the `greenhouseAlerts` import at `:117`; there is no regime/outlook alert source, and `FieldObservation` (`:172-187`) has no `regime`, `expectedPrecipBias`, or `outlook` field. [[lat.md/tools#Observations]] The agent must remember to call a separate tool whose existence it is not told about in the observation.
- **No outlook tool.** `information-programs.md` documents advice/rumour/subscription information, but no tool translates a climate regime into a crop or planting recommendation; a tools-wide grep for `regime|outlook` finds only `get_climate` plus an unrelated scheduler comment (`src/farmbench/tools/registry/scheduler.ts:523`).
- **Fallback schema does not list `get_climate`.** `input-schema-fallbacks.json#tools` has no `get_climate` key, though it has `get_weather_forecast`. A native tool-caller gets only the generic common keys, so the tool is discoverable but under-described. [[lat.md/tool-domains#Schema fallbacks]]
- `weatherYear` (`src/farmbench/engine/weather.ts:849-855`) is exported publicly (`src/farmbench/public/engine.ts:903`, `src/farmbench/public/engine-production.ts:98`) but simply loops `dailyWeather(seed, day)` with **no regime applied**, so any agent that uses it for a pre-season outlook sees a regime-neutral year.

## How to fix

1. Surface climate in `buildObservation` (`observe.ts`): add a `climate` view with `regime.kind`, `precipitationMultiplier`, `temperatureDeltaC`, `severity`, `endsYearIndex`, and `history`, plus a `climateAlerts()` source with an `enablingTool: 'get_climate'`.
2. Add `get_climate` to `input-schema-fallbacks.json#tools` with its (empty/common) argument surface, and add a `regimeOutlook` block to the `get_climate` result that converts the regime into plain-language planning implications.
3. If regimes are to be a scored-year edge, either start regimes at year 0 in a dedicated climate scenario (see F-01) or publish a multi-year scored horizon; otherwise document explicitly that `get_climate` is a no-op read for the whole 365-day run.

## Evidence

Source-verified: `observe.ts:117,172-187`; `advanced-systems.ts:1614-1643,1720`; `observability.ts:94,1238`; `observe.ts:412`; `weather.ts:568,849-855`; `clock.ts:82-97,125-130`; `season/manager.ts:8`; `state/types.ts:449-450`; `advanced-systems-state.ts:235-257`; `invariants-advanced-systems.ts:219,706-759`; `input-schema-fallbacks.json#tools` (parsed). Runtime dispatcher probe unavailable (environment EIO), see folder README.
