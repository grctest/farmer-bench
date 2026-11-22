# Stage 1 — Orientation

The agent must see the freeze threat before it kills stock water: forecast cold, current frozen share, drinkable litres, reserve cover, and which paddocks have locked water. The read surface is split: the detail tool `get_herd_status` is genuinely informative, while the compact per-round observation exposes only the raw water volume and no freeze signal at all.

## What works

- `get_weather_forecast` is registered (`src/farmbench/tools/registry/observe.ts:412`) and returns multi-day forecast intervals with confidence (`observe.ts:440-475`); its fallback schema exposes `days`/`field_id` (`src/farmbench/tools/input-schema-fallbacks.json`, `tools.get_weather_forecast`). `get_climate` exposes the active regime and bounded history (`src/farmbench/tools/registry/advanced-systems.ts:1615-1642`). [[lat.md/weather#Forecasts]] [[lat.md/weather#Climate regimes]]
- `get_herd_status` (`src/farmbench/tools/registry/foundation.ts:71`) publishes `waterQuality` including `frozenFraction` (`:226`, derived from `dailyWeather` when the herd has no quality seam), a full `reserves` report from `reserveQualityReport` (`:180-190`, `:248`), and `RESERVE_ALERT`s such as `water frozen` / `water under one day` with `enablingTool: 'manage_livestock'` (`:288-290`). An agent that calls this tool can see the freeze threat and its reserve cover. [[lat.md/nutrient-herd-detail#Reserves and mortality]]
- `manage_water_ops action=status` returns the last three `troughChecks`, `heatedTroughs`, and alert ids (`src/farmbench/tools/registry/water-operations.ts:136-163`), so checks are readable.
- `get_observation` publishes pending inputs, work orders, notices and alerts via `buildObservation` (`src/farmbench/engine/observe.ts#buildObservation`), and `waterOpsAlerts` is one of its alert sources (`observe.ts:963`). [[lat.md/tools#Observations]]

## What is broken or missing for an AI agent

- **No freeze signal in the compact observation.** The `herds` view exposes `feedReserveKg`, `healthPct`, `waterReserveL`, `productUnits` and breeding, but no frozen fraction, drinkable litres, reserve days, heater state or thirst tier (`observe.ts:708-719`). A text-only agent that does not separately call `get_herd_status` sees a full trough and no warning.
- **No forecast-driven freeze warning.** `buildObservation`'s alert assembly (`observe.ts:930-969`) has ~30 domain sources, including `waterOpsAlerts` at `:963`, but none projects tomorrow's `tMinC` onto each herd's water. The forecast tool reports weather, not its consequence for drinkable water, so the agent must do the arithmetic itself.
- **No paddock-water view.** `paddockWaterShare` (`src/farmbench/engine/grazing.ts:375-383`) has no production caller and no tool publishes a paddock's frozen share or `waterHeated` flag; the agent cannot rank paddocks by locked water from any read surface.
- **Two competing "heated" readings.** `heatedTroughs` from `manage_water_ops status` and `waterQuality.heated` from `get_herd_status` describe different seams (see [stage 4](stage-4-heated-troughs.md)); the two reads can disagree after a heater purchase. [[lat.md/tool-domains#Schema fallbacks]]

## How to fix

- Add `frozenWaterFraction`, `drinkableWaterL`, `waterDaysRemaining`, `heatersActive`, and `worstThirst` to the `herds` projection in `buildObservation` (`observe.ts:708-719`), sourced from the same persisted `herd.waterQuality.frozenFraction` that the nightly tick writes (`livestock-tick.ts:185,999`) rather than a fresh caller-supplied projection.
- Add a `freezeForecastAlerts()` source to `buildObservation` (`observe.ts:930-969`) that uses `dailyWeather(seed, day+1).tMinC` and `waterFreezeFraction` per herd, with `enablingTool: 'manage_livestock'` (effective thaw) or `manage_water_ops` once F-01 is fixed.
- Expose `frozenWaterShare` and `waterHeated` from `checkRotation`/`paddockWaterShare` in `manage_housing status` and `get_herd_status`, and name them in any rotation refusal.

## Evidence

Source-verified: `foundation.ts:71,180-190,226,248,288-290`; `observe.ts:708-719,930-969`; `observe.ts:412,440-475` and `advanced-systems.ts:1615-1642` tool registries; `registry/water-operations.ts:136-163`; `grazing.ts:375-383`; `livestock-tick.ts:185,999`. Runtime probe unavailable (environment EIO), see folder README.
