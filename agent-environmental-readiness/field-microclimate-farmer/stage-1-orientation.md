# Stage 1 — Orientation

At the start of the season the agent needs to read each field's microclimate profile and the regional outlook. The read surface is healthy for soil, work orders, forecast and climate, but the persona's four attributes are absent from state, observation and every public schema: there is nothing to read, so a microclimate strategy cannot even be formulated.

## What works

- `get_field_status` is registered phase-free in `src/farmbench/tools/registry/observability.ts:91-100`; its handler returns `fieldId`, `acres`, `trafficable`, `soilWaterMm`, `soilTempC`, soil texture/nutrients/pH, `soilClass`, drainage, `gddAccrued`, crop id/stage and zone/prescription rows (`:129-190`). `get_fields` is registered at `src/farmbench/tools/registry/observe.ts:278-280`. [[lat.md/tool-catalog#Observation and memory]]
- `buildObservation` (`src/farmbench/engine/observe.ts:667-700`) projects the same field facts into the per-round observation, and `FieldObservation` (`observe.ts:173-190`) adds tillage, compaction, nitrate, residue, amendment and intercrop detail. It carries work-order alerts, deadlines and ~30 domain alert sources (`:935-969`). [[lat.md/tools#Observations]]
- `get_weather_forecast` is live (`observe.ts:412-480`): it returns 1–7 day p10/p50/p90 intervals from `forecastWeatherWithConfidence` and narrows them when weather sensors are installed. `get_climate` is a read-only live tool returning the active regime, history, catalog definition and last update (`advanced-systems.ts:1614-1645`). [[lat.md/weather#Forecasts]] [[lat.md/weather#Climate regimes]]
- A field's trafficability is genuinely simulated and written back by the agronomy tick (`agronomy.ts:789-799`), so the agent sees a live `trafficable` boolean rather than a fixture flag.
- `FieldState` does carry nearby signals: `frostRiskFlag`, `frostGuardOrdinal`, `protectedStructure`, distances to water/well/house (`state/field-state.ts:139-181`). These belong to frost-protection arming, greenhouses and spray setbacks — not to microclimate profiles.

## What is broken or missing for an AI agent

- **The profile is nowhere in state.** `FieldState` (`state/field-state.ts:27-193`) has no `frostPocketOffsetC`, `relativeElevationM`, `hailRiskMultiplier`, `drydownRatePctPerDay` or `locationM`. `FieldWeatherProfile` is declared only as an optional function argument in `weather.ts:330-341`, so a field cannot "carry" its own microclimate.
- **No read tool exposes it.** `get_field_status` output (`observability.ts:158-190`) and `FieldObservation` (`observe.ts:173-190`) omit all four attributes; there is no `get_field_microclimate`/`get_cell_weather` registration anywhere in `tools/registry/`.
- **No schema can express it.** All 339 generated fallback schemas in `tools/input-schema-fallbacks.json` (built by `input-schema-fallbacks.ts:11,105,240,253`) contain no microclimate argument keys — only `frost_override` / `frostOverride` / `frostRisk`. `get_climate` has a hand-written schema but reports only the regional regime. [[lat.md/tool-domains#Schema fallbacks]]
- **Forecast is regional-only at the surface.** The fallback schema for `get_weather_forecast` lists `field_id`, but the handler (`observe.ts:418-480`) never reads it; every caller receives the same regional forecast.
- **No alert or advisory.** `buildObservation`'s alert list (`observe.ts:935-969`) has no frost-pocket, elevation, hail-exposure or drydown source; the agent gets no prompt to differentiate fields even if it could infer the numbers.

## How to fix

- Add `readonly microclimate?: FieldWeatherProfile` to `FieldState` (`state/field-state.ts:27`), seed it from a new per-field catalog/scenario table, and keep it optional so standard hashes stay unchanged when absent ([[lat.md/architecture#Rulesets and comparability]]).
- Extend `FieldObservation` (`observe.ts:173-190`), the `buildObservation` field map (`:672-700`) and `getFieldStatus`'s row object (`observability.ts:158-190`) with the four attributes plus a per-field effective `tMinC`.
- Add a hand-written `get_field_microclimate` tool (do not rely on the generated fallback keys, which have no microclimate vocabulary) and a `microclimateAlerts()` source in `buildObservation` that names `harvest_field` / `plant_field` as enabling tools when a frost pocket or high hail multiplier is material.

## Evidence

Source-verified: `weather.ts:326,330-341`; `state/field-state.ts:27-193`; `observe.ts:173-190,412-480,667-700,935-969`; `observability.ts:91-100,129-190`; `advanced-systems.ts:1614-1645`; `tools/input-schema-fallbacks.ts:11,105,240,253` and `input-schema-fallbacks.json` (339 entries, no microclimate keys). Runtime dispatcher probe unavailable (environment EIO); see folder README.
