# Stage 1 — Orientation (bee-foraging-weather)

**Status: working, with a named-tool gap.** The agent can see daily flight weather and a live forage index, but one tool name cited by the prompt is not registered.

## Design intent

`lat.md/weather.md` says seeded daily weather (temperature, precipitation, humidity, wind) gates fieldwork and feeds apiary risk; `lat.md/livestock.md#Apiary` says site quality and bloom nectar drive forage. `lat.md/agent-readiness.md` requires that state be published through `buildObservation` with enabling tools.

## What works

- `src/farmbench/engine/observe.ts:904-931` publishes an `Observation.weather` view with `tMinC`, `tMaxC`, `precipMm`, `windMs`, `relativeHumidityPct`, `smokeIndex`, `pWetTomorrow`, work-window statuses and a `heatDome` sub-view; `Observation.climate` (`:932-942`) exposes the active regime and enabled extreme pack.
- `manage_bees action=forage` (`src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:1291-1371`) computes `forageIndex` from live `weatherForRunDay` when the agent omits `tMaxC`, and returns `{forageIndex, geographyFactor, weather, blooming, bloomFieldIds, floraBasis}`.
- `get_apiary_quality` is registered (`src/farmbench/tools/registry/foundation.ts:122, 733-739`) and returns colony health, honey grade, withdrawal status, buyer standing and split readiness (`:535-585`).
- `apiaryAlerts` (`src/farmbench/engine/bees.ts:598-705`) surfaces bloom, water, mite, smoke, siting, queen, withdrawal and split alerts, several with `requires`/`enablingTool`.
- The provider-facing schema can express every handler argument: `input-schema-fallbacks.ts#ENV_READINESS_HANDLER_ARG_KEYS` (`:22-161`) is merged into `COMMON_TOOL_ARG_KEYS` (`:331`) and then into every per-tool fallback via `fallbackArgKeysFor` (`:471-477`).

## What is broken / missing for an AI agent

- `get_bee_treatment_guard` is **not registered**; the only source references are the lifecycle duty at `src/farmbench/engine/lifecycle-chains.ts:209` and prompt text. Withdrawal state is still visible through `get_apiary_quality` (`foundation.ts:574-577`) and `Observation.apiary[].withdrawalActive` (`observe-views.ts:1458-1461`), so this is a naming/discovery gap rather than hidden truth.
- No observation field publishes the **numeric forage index** itself; the agent must call `manage_bees action=forage` to get it, and that read omits drought severity (see stage 5).

## How to fix

Register `get_bee_treatment_guard` as an alias entry in `foundationToolEntries` that returns the withdrawal payload from `apiaryQuality`, or update `lifecycle-chains.ts:209` to name `get_apiary_quality`. Add `forageIndex` and drought severity to `Observation.apiary` so the risk is visible without an extra tool call.
