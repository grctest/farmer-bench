# Stage 1 — Orientation

See [README.md](README.md). This stage asks whether the agent sees frost-tender crops, growth stage, and forecast night lows.

## What works

- `get_field_status` (`src/farmbench/tools/registry/observability.ts:184`, rows :220-310) returns crop id/stage, `frostDamagePct`, and `gddAccrued`; `FieldObservation` declares `frostDamagePct` at `src/farmbench/engine/observe.ts:173` and projects it at `src/farmbench/engine/observe-views.ts:1289-1291`.
- A freeze forecast is exposed through `Observation.water.winterisation.forecastMinC` and `freezeRiskTonight` (`src/farmbench/engine/observe.ts:968-976`; built at `src/farmbench/engine/observe-views.ts:1068-1075,1119-1137`) using `isEventActive(...,'frost',...)` and field weather. [[lat.md/weather#Forecasts]]
- `get_weather_forecast` (`src/farmbench/tools/registry/observe.ts:418-500`) gives up to 7 days of tMin intervals; the frost event catalog (`src/farmbench/catalog/data/events/events.json`) is readable through `get_climate`/event tools.
- `observe-alerts.ts:837-844` emits `crop:frost:<field>` with `enablingTool:'get_field_microclimate'` when `frostDamagePct ≥ 0.2`, and alert-named tools are promoted into the prompt slice (`src/farmbench/providers/prompt.ts:282-293`).

## What is broken / missing for an agent

1. **No dedicated arming/capacity view.** `FieldObservation` has no `frostArmed`, `frostGuardSurvivalFactor`, `protectedBufferC`, or arming-capacity field; `manage_water_ops` status does not expose arm records in the compact observation.
2. **`frostRiskFlag` is still write-only** — written by planting/harvest tools, read only by its declaration and an invariant type check; the agent never sees the risk the tools recorded.
3. The freeze forecast lives under `water.winterisation` (a pipe-burst framing), not a field-level frost-risk view, so an agent must infer crop relevance from a generic `forecastMinC`.

## How to fix

- Add `frostForecastMinC`, `frostArmed`, `frostGuardSurvivalFactor`, `protectedBufferC` and `frostCapacity` to `FieldObservation`/`get_field_status`, sourced from `waterOpsFor(state).frostArms` and `frostBufferC(field)`.
- Surface or delete `frostRiskFlag`; add a dedicated pre-night frost alert naming `manage_water_ops` as enabling tool.
