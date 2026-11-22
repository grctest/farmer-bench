# Stage 1 — Orientation

Before committing seed, the agent needs to see soil water, recent rainfall, ET demand, and the forecast dry spell. The read surface is partly healthy — field soil water, soil temperature, stage, a 7-day precip/ET forecast and the active climate regime are live — but there is **no derived water-stress signal, no ET-deficit readout, no recent-rain view and no stage-risk alert**, and the field-status tool named in the prompt is not actually registered. [[lat.md/tool-catalog#Observation and memory]]

## What works

- `get_fields` (`src/farmbench/tools/registry/observe.ts:278`) and `get_soil_report` (`:758`) are live reads. `buildObservation` (`src/farmbench/engine/observe.ts#buildObservation:667-707`) projects `FieldObservation` (`:173-190`) with `soilWaterMm` (`:677`), `soilTemperatureC`, `gddAccrued` and crop `id`/`stage` (`:680-687`), plus optional tillage, compaction, nitrate, residue and amendment fields. The agent can see stored soil water and crop stage. [[lat.md/tools#Observations]] [[lat.md/crops#Soil]]
- `get_weather_forecast` (`src/farmbench/tools/registry/observe.ts:412-479`) returns up to seven days of `forecastWeatherWithConfidence` intervals for `precipMm` and `et0Mm`, with sensor-driven narrowing (`:448-479`). A low p50 precip band is an indirect dry-spell hint. [[lat.md/weather#Forecasts]]
- `get_climate` (`src/farmbench/tools/registry/advanced-systems.ts:1614-1644`) is a read-only live tool returning the active regime, bounded history, catalog definition and last update. Regime multipliers change rain/ET (`weather.ts#applyClimateRegime:615-650`: `drought` regime `precipMm *= 0.35`, `et0Mm *= 1.25`). [[lat.md/weather#Climate regimes]]
- `get_observation` (`observe.ts:251`) publishes pending inputs, work orders, notices, deadlines and opportunities in one view. [[lat.md/tools#Observations]]

## What is broken or missing for an AI agent

- **`get_field_status` is not a registered tool.** It appears only in the stale `src/farmbench/tools/input-schema-fallbacks.json` and in `.pa-probe-*.ts` scripts; no `.ts` source registers a tool by that name (`get_fields` and `get_soil_report` are the real names). A provider agent that follows the prompt/`lat.md/tool-catalog` surface may call a tool that does not exist. [[lat.md/tool-domains#Schema fallbacks]]
- **No water-stress or ET-deficit view.** `FieldObservation` (`observe.ts:173-190`) exposes raw `soilWaterMm` but no `waterStress` index (the live one is `soil.ts#waterStress:438-445`), no ETa/ETm, no deficit, and no `WATER_STRESS_KY`/stage signal. The agent cannot see the quantity that actually drives yield.
- **No recent-rain readout.** `buildObservation` (`:667-707`) has no `rainMmLast24h`/`rainMmLast48h`; the agent sees the *state* (soil water) but not the *event* (the dry spell) that produced it.
- **No drought alert source.** Grep for `drought|waterStress|soilMoisture|et0` in `observe.ts` returns zero matches; the alert assembly has no agronomic-weather or stage-risk source. The forecast tool shows intervals but no "flowering-week dry spell" warning. [[lat.md/tools#Observations]]
- **Stand sizing has no moisture input.** The persona wants to "size stands to match stored moisture," but `populationFactor = Math.min(1, seedUnits / targetUnits)` (`src/farmbench/tools/registry-work-order-planting.ts:310`) is a seed-rate ratio with no soil-water term. Orientation cannot produce a moisture-matched population recommendation.

## How to fix

- Register a real `get_field_status` alias or replace every doc/prompt reference with `get_fields` + `get_soil_report`; regenerate `input-schema-fallbacks.json` so stale tool names are removed.
- Add `waterStress`, `etActualMm`, `etPotentialMm`, `etDeficitMm`, `rainMmLast48h` and `stressStage` to `FieldObservation` (`observe.ts:173-190`) and populate them in `buildObservation` (`:667-707`) from the same flux already computed in the agronomy tick (`agronomy.ts:694-702,1124-1135`).
- Add a `stageWaterRisk()` alert source to `buildObservation` that names the crop stage, the active `WATER_STRESS_KY` stage key and the recommended action, with an `enablingTool` that routes to the planting/sizing surface once that seam exists.

## Evidence

Source-verified: `observe.ts:173-190,251,278,667-707`; `tools/registry/observe.ts:278,412-479,758`; `tools/registry/advanced-systems.ts:1614-1644`; `weather.ts:615-650`; `soil.ts:438-445`; `tools/registry-work-order-planting.ts:310`; `agronomy.ts:694-702,1124-1135`. `get_field_status` absence verified across all `src/**/*.ts` plus the fallback JSON. Runtime dispatcher probe unavailable (environment EIO), see folder README.
