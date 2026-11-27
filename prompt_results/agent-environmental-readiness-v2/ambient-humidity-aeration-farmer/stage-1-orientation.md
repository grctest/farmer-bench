# Stage 1 — Orientation (ambient-humidity aeration farmer)

## Design intent

`lat.md/crops.md#Yield and harvest` and `lat.md/tool-catalog.md#Observation and memory` frame harvest moisture as a graded, settled lot attribute; the agent must be able to see grain moisture, ambient air and aeration state before deciding to run the fan or the dryer.

## Exposed / reachable / functional

- **Grain moisture is exposed.** `get_inventory`-style observation slices publish `lot.moisturePct` at `src/farmbench/engine/observe-views.ts:290`, and the lot-level readout in `observe-views.ts:337-371` adds `wetHoldingHours`, `wetHoldingLimitHours`, mycotoxin status and quality. `get_storage_status` (`src/farmbench/tools/registry/observability.ts#get_storage_status:118`, description at `:125-126`) is a read-only tool that returns per-lot moisture plus ambient `airTemperatureC`, `relativeHumidityPct`, `equilibriumMoisturePct` and the sample-grade threshold (`:162-175`).
- **Air/humidity read is real.** `get_storage_status` reads `dailyWeather(context.seed, day)` (`:141-146`) and recomputes EMC with `aerationEquilibriumMoisturePct` (`:158-161`); it falls back to 20 °C / 65% only if weather access throws.
- **Schemas are enabling.** `input-schema-fallbacks.json` has no dedicated `get_storage_status` entry, but `fallbackArgKeysFor` (`src/farmbench/tools/input-schema-fallbacks.ts:471-478`) merges `COMMON_TOOL_ARG_KEYS`, which include `relativeHumidityPct`, `airTemperatureC`, `action` and `lotId` (`:346-468`, plus `ENV_READINESS_HANDLER_ARG_KEYS:91-99`). The agent can name a lot and request a read.
- **State persists aeration metadata.** `withAerationMetadata` (`engine/storage-logistics.ts:33-54`) writes `lastAeratedDay`, `aerationEquilibriumTargetPct`, `grainTemperatureC`, `grainHumidityPct` onto the lot; these are optional state seams (`storage-logistics.ts:12-20`).

## Broken / missing for an AI agent

- `buildObservation` (`engine/observe-views.ts#buildObservationContext:909`) publishes `externalities` (soil quality, neighbour standing, verified-credit count) at `:919-944` but has **no grain-moisture, EMC, RH or aeration block**, and the alert aggregation has no drying/moisture source. The agent must proactively call `get_storage_status`/`get_inventory` to perceive its central mechanic; it receives no `enablingTool` hint that a wet lot should be aerated or dried.
- The `grainTemperatureC` override accepted by `get_storage_status` (`observability.ts:151-157`) is absent from both the generated fallback table and `COMMON_TOOL_ARG_KEYS`, so the simulated grain-temperature read cannot be supplied by a schema-conformant caller (Low).
- There is no `dryingAlerts()`/`aerationAlerts()` source analogous to `workWindowAlerts` (`lat.md/weather.md#Work windows`), so a wet-holding lot approaching its spoilage limit is silent in the day prompt.

## How to fix

Add a `grainMoisture` view to `buildObservationContext` with per-lot `moisturePct`, `equilibriumMoisturePct`, `ambientRhPct`, `wetHoldingHours/Limit`, `aerationRecommended` and `dryingWindowOpen`, plus a `dryingAlerts()` source with `enablingTool:'manage_storage'` and exact aerate/dry arguments. Add `grainTemperatureC` to `ENV_READINESS_HANDLER_ARG_KEYS` and regenerate `input-schema-fallbacks.json`.
