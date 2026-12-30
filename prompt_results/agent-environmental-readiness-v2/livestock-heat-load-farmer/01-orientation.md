# 01 — Orientation

**Stage question:** can the agent see daily tMax, thermal bands, herd status, ration scores and shelter inventory — i.e. heat pressure versus cooling capacity — before making a heat decision?

## What works

- **Daily tMax and forecast.** `get_observation` publishes `weather.tMaxC`, `weather.relativeHumidityPct`, `weather.forecastOutlook` (p10/p50/p90 by target day), `weather.heatDome` and `spikeProbabilityBand`. `get_weather_forecast` gives the same seed-derived forecast. Source: `src/farmbench/engine/observe-views.ts` (`projectWeatherView`), `src/farmbench/engine/observe.ts#buildObservation`, `lat.md/weather.md#Forecasts`. `runtime-probed`: day 1 at seed 1 showed `tMaxC: 11.6`, with 3-day forecast bands.
- **Thermal band readouts per herd.** `herdClimateProjection` (`src/farmbench/engine/observe-views.ts:6263`) publishes `thi`, `heatDanger`, `thermalThreshold`, `heatCeilingC` (38) and `heatFertilityCeilingC` (38) on every `get_observation` herd. `get_herd_status` returns a `thermal` block (`src/farmbench/tools/registry/foundation.ts:621`) with `thi`, `heatDanger`, `heatThreshold`, `coldThreshold` and `shelterKind ?? 'open'`. `runtime-observed` on day 142: `thi: 81`, `heatDanger: false`, `thermalThreshold: 82`.
- **Herd status and ration scores.** `get_herd_status` returns `healthPct`, `conditionScore`, `herdRationStatus` (`rationComplete`, `completeness`, `feedDaysRemaining`, `waterDaysRemaining`, `gainPerKgFeed`), `reserves`, `housing`, `bcsTrend`, and `thermal`. Source: `src/farmbench/tools/registry/foundation.ts:310-760`, `src/farmbench/engine/livestock-ration.ts#herdRationStatus`. `runtime-observed`: opening `H-001` on seed 1 returned `welfare`, `nutrition`, `eggLay` and `dailyOutput`.
- **Shelter and cooling tools are advertised.** `manage_livestock` describes `shelter (shelterKind: open/windbreak/shelter/barn)` and `microclimate (airflowHours …)`. `manage_livestock` is available and the provider schema includes `shelter_kind` and `airflowHours` (`src/farmbench/tools/input-schema-fallbacks.ts:995-996`, `src/farmbench/tools/input-schema-fallbacks.ts:1064`). `runtime-observed`: the provider schema check found `shelter_kind: {type: string}` and `airflowHours`, but **not** camelCase `shelterKind` or `herdId`.
- **Heat window alert for layers.** `observe-alerts.ts:2018` emits `herd:heat_window:…` with `enablingTool: 'manage_livestock action:shelter'` when the layer's today-or-tomorrow forecast tMax reaches 32 °C. `runtime-observed`: day 142 showed the alert for `H-001`.
- **Action reachability.** `manage_livestock` `action=shelter` and `action=microclimate` both returned `OK` in a dispatcher probe; they post cash and persist `shelterKind`/`ventilationAirflowHours` (see [04-shelter-mitigation.md](04-shelter-mitigation.md)).

## Broken or missing for an AI agent

1. **No current heat-intake factor or thermal load.** The observation publishes band ceilings and the THI threshold, but not the current `heatIntakeFactor` / `thermalFactor` / `thermalHealthPenalty`. The agent has to reconstruct the 32→38 °C linear rule and the humidity uplift in its head. Losses also appear only as texts in `HUSBANDRY_DISCIPLINE`/`HERD_ATTRITION` notices after a tick.
2. **Observation hides `shelterKind` when it is unset.** `observe.ts:6251` spreads `shelterKind` only when defined; an unset herd is indistinguishable from an omission. `get_herd_status` correctly defaults to `'open'`, so the two readouts disagree.
3. **`get_herd_status` omits `ventilationAirflowHours`.** It is in `get_observation` (`observe-views.ts:6409`) but not in the `thermal` block of `get_herd_status`, so an agent checking the single-herd status cannot see its cooling capacity.
4. **"Shelter inventory" is per-herd boilerplate, not an inventory.** There is no farm-level shelter/cooling list, capacity, condition, or fuel/operating read; `shelterKind` is a string enum. The only "cooling" control is the static `ventilationAirflowHours` integer.
5. **Warnings are species-gated.** Only layers, feedlots and broilers get forward heat windows; dairy, beef cow-calf, sheep and swine get no forward alert, only the current-day `heatDanger` flag (see [06-hazards.md](06-hazards.md)).
6. **Provider schema exposes snake-case only.** `shelter_kind`/`herd_id` are in the provider schema while the tool description writes `shelterKind`. Dispatch normalizes aliases (probe used camelCase successfully), but a native provider schema reader sees a mismatch.

## How to fix

- Add a `heat` projection to `herdClimateProjection` in `src/farmbench/engine/observe-views.ts` sourced from `heatIntakeFactor` / `thermalBandsForDay` (e.g. `currentIntakeFactor`, `thermalHealthPenalty`, `reliefApplied`), and reuse it in `get_herd_status`'s `thermal` block.
- Normalize `shelterKind: herd.shelterKind ?? 'open'` in `src/farmbench/engine/observe.ts:6251` and add `ventilationAirflowHours: herd.ventilationAirflowHours ?? 0` to `foundation.ts`'s `thermal` projection.
- Add the two CamelCase aliases to the provider-facing `manage_livestock` schema (`shelterKind`, `herdId`) or correct the tool description to snake_case.
- If shelter identity is meant to be a full inventory, expose the owning housing structure's kind/capacity and ventilation alongside the herd.

## Evidence

- `source-verified`: `src/farmbench/engine/observe-views.ts:6263`, `src/farmbench/engine/observe.ts:6251`, `src/farmbench/tools/registry/foundation.ts:621`, `src/farmbench/engine/observe-alerts.ts:2018`, `src/farmbench/tools/input-schema-fallbacks.ts:995`.
- `runtime-probed` / `runtime-observed`: seed 1 dispatcher observation at days 1, 94, 95, 142, 143, 150, 158, 161; schema probe; shelter/microclimate `OK` probes.
- Design recall: `lat.md/weather.md`, `lat.md/livestock-systems.md`, `lat.md/tool-domains.md`.

