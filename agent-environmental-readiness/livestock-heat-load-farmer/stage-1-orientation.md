# Stage 1 — Orientation

Before acting on heat, the agent needs to see daily tMax, a thermal band, its herd's intake/condition, and its standing cooling capacity. The read surface is split: a forecast tool does publish `tMaxC`, but the daily observation loop publishes no weather or heat view at all, and shelter state is only available through a mutation-domain tool. The agent cannot tell "heat pressure" from "cooling capacity" without leaving the normal observation path.

## What works

- `get_weather_forecast` is registered (`src/farmbench/tools/registry/observe.ts:412`) and its confidence intervals include `tMaxC` (`:478`); `get_climate` exposes the active regime, bounded history and catalog definition through [[src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries]]. [[lat.md/weather#Forecasts]] [[lat.md/weather#Climate regimes]]
- `manage_livestock action=inspect` returns the whole `HerdState` (`src/farmbench/tools/livestock/registry-livestock.ts:100-102`), including `shelterKind`, `healthPct`, `avgWeightKg` and `conditionScore`, so an agent that knows to call it can read cooling capacity and heat damage.
- `get_observation` publishes `pendingInputs`, work orders, notices, deadlines, opportunities and alerts (`src/farmbench/engine/observe.ts#buildObservation`; [[lat.md/tools#Observations]]), so a heat-related notice (when one exists) and general herd attrition alerts are visible.
- `get_action_capacity` reports crew/machine slots, and livestock tools are advertised only once a herd exists (`src/farmbench/tools/livestock/livestock.ts:18,45`; [[lat.md/tool-catalog#Field and animals]]).

## What is broken or missing for an AI agent

- **No heat view in the daily loop.** `HerdObservation` (`src/farmbench/engine/observe.ts:193-210`) exposes only id/species/head plus feed, health, water, product, weight, lactation, breeding and calving fields. `buildObservation`'s herd mapper (`:708-748`) copies exactly those. There is no `tMaxC`, `thermalBand`, `heatIntakeFactor`, `thermalHealthPenalty`, `conditionTrend` or `shelterKind`.
- **No weather view at all in `buildObservation`.** A targeted scan of `observe.ts` finds only soil temperature (`:178,678`) and `paused_weather` work-order text (`:896,915-916,1580`); there is no daily weather or forecast section. The agent must spend a separate tool call on `get_weather_forecast` and remember the number itself.
- **No heat alert.** The herd alert block (`observe.ts:2028-2052`) covers dairy dry-off, calving and a generic `attrition_risk` when `healthPct < 40` or disease is active. Nothing fires when tMax crosses 32 °C or when a heat intake cut is applied, so there is no `enablingTool` pointing at the shelter action before losses land.
- **Cooling capacity is not a first-class read.** `get_herd_status` does not publish `shelterKind`; the only documented way to see it is `manage_livestock inspect`. There is no "shade/cooling" tool group — a scan of the 339 generated tool entries finds no tool name containing `cool`, `shade` or `shelter`. [[lat.md/tool-domains#Schema fallbacks]]
- **The shelter action itself is undiscoverable.** `manage_livestock`'s advertised action list (`src/farmbench/tools/livestock/livestock.ts:17`) omits `shelter`, so a text-only agent reading the tool catalogue has no reason to try it (see stage 4 and F-04).

## How to fix

- Extend `HerdObservation` (`observe.ts:193-210`) with `shelterKind`, `tMaxC`, `thermalBand`, `heatIntakeFactor`, `thermalHealthPenalty` and `conditionTrend`, and populate them in the mapper at `:708-748` from the same `weatherForRunDay` call the tick uses.
- Add a `heatAlerts()` source to `buildObservation` around the existing herd alert block (`observe.ts:2028-2052`) with `enablingTool: 'manage_livestock'`, `action: 'shelter'` when tMax ≥ 32 °C and `shelterKind` is `open`/`windbreak`, so the agent is told the mitigation before the intake/gain haircut applies.
- Add a small read-only `get_heat_status` tool (or add shelter/temperature fields to `get_herd_status`) so cooling capacity does not require a mutation-domain inspect call.

## Evidence

Source-verified: `observe.ts:178,193-210,678,708-748,896,915-916,1580,2028-2052`; `tools/registry/observe.ts:412,478`; `tools/livestock/livestock.ts:17,18,45`; `tools/livestock/registry-livestock.ts:100-102`; generated fallback table (`input-schema-fallbacks.json`, 339 tools, none heat/cool/shade/shelter named). Runtime dispatcher probe unavailable (environment EIO), see folder README.
