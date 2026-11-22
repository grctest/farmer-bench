# Stage 1 — Soil N pool orientation

Before applying N, the agent needs to see mineral N pools, wetness/saturation, rain history, and drainage state. The read surface is partly healthy — field status, forecast, and a real soil-test tool with rainfall-based nitrate invalidation all work — but the agent sees only a single nitrate number, no saturation or N-flux view, and no loss alert, so it cannot tell that a loss event has occurred until after the fact.

## What works

- `get_field_status` / `get_fields` expose `soilWaterMm`, `soilTempC`, total `soil.nitrogenKgHa`, texture, organic matter, pH, and the full `drainage` record for each field (`src/farmbench/tools/registry/observability.ts:94,158-189`; tool group `observabilityToolEntries`). [[lat.md/tool-catalog#Observation and memory]]
- `get_observation` projects `FieldObservation` (`src/farmbench/engine/observe.ts:173-190`) from field state at `observe.ts:672-707`, including `soilWaterMm`, `soilTemperatureC`, `trafficable`, and — when the pool exists — `soilNitrateKgHa` (`observe.ts:694-696`). `trafficable` is genuinely simulated each tick from `isTrafficable` plus tile reopening (`src/farmbench/engine/agronomy.ts:789-799`; `src/farmbench/engine/soil.ts:448-456`).
- `get_weather_forecast` is registered (`src/farmbench/tools/registry/observe.ts:412`) and returns up to 7 days of `forecastWeatherWithConfidence` with explicit `precipMm` p10/p50/p90 bands, narrowed by installed weather sensors (`observe.ts:452-481`). Its fallback schema exposes `days` and `field_id` (`src/farmbench/tools/input-schema-fallbacks.json`, `tools.get_weather_forecast`). [[lat.md/weather#Forecasts]]
- `soil_test` is a real handler (`src/farmbench/tools/registry/field-work.ts:676-866`): it charges a composite fee, posts a ledger entry, creates a dated `SoilTestRecord`, and can apply a real nitrate credit to the field's N pool (`field-work.ts:793-824`). Its fallback schema exposes `fieldId` and `samplingMode`/`sampling_mode`. [[lat.md/precision-agronomy#Soil testing]]
- The soil test's sampling-condition helper genuinely reconstructs 7 days of field-level precipitation (`src/farmbench/tools/registry/field-work.ts:1458-1526`) and `assessSoilTestSamplingConditions` invalidates nitrate when >50 mm fell in the prior 7 days or fertilizer/manure was applied within 28 days (`src/farmbench/engine/soil-test.ts:245-296`). This is the one place where heavy rain is already agent-visible.

## What is broken or missing for an AI agent

- **No saturation or water-filled-pore-space view.** `FieldObservation` has `soilWaterMm` but no saturation/WFPS field, and `get_field_status` exposes neither `soil.saturation` nor a computed WFPS. The persona's core state variable — is the soil saturated enough to denitrify — is not published. [[lat.md/crops#Soil]]
- **Only nitrate, not the full mineral-N split.** `FieldObservation.soilNitrateKgHa` (`observe.ts:186`) is the nitrate pool only; `ammoniumNitrogenKgHa` and the `activeOrganicNitrogenKgHa` source term are absent. The agent cannot reconcile a mass balance from the observation surface.
- **No N-process flux or recent-rain readout.** `SoilUpdateResult.nitrogenProcessFlux` (`src/farmbench/engine/soil.ts:72-76`) is never returned by any tool, and `buildObservation` has no weather/precipitation view; its ~30 alert sources (`observe.ts:935-969`) include nothing soil-N or mineralization/denitrification/leaching related. The agent sees pool *levels* but not the *event* that moved them. [[lat.md/tools#Observations]]
- **The soil-test waterlogging invalidation is unreachable.** `assessSoilTestSamplingConditions` tests `waterContentFraction > 0.9 * saturationFraction` (`soil-test.ts:268-281`), but the handler supplies `waterMm / 1000` (≤0.26 for loam, ≤0.26 for clay) against a saturation fraction of 0.415–0.51 — so 0.9 × saturation ≥ 0.37 and the branch can never fire. Only the >50 mm/7-day rain branch is live. [[lat.md/precision-agronomy#Soil testing]]
- **The trafficability reason helper is dead.** `soilTrafficabilityReason` (`src/farmbench/engine/soil.ts:322-326`, alias `:342`) has no production caller (verified across all readable `src/**/*.ts`); the agent gets a boolean `trafficable` but never `'saturated'` vs `'frozen'` vs `'trafficable'`.

## How to fix

- Add `soilSaturationFraction`, `waterFilledPoreSpace`, `ammoniumNitrogenKgHa`, `activeOrganicNitrogenKgHa`, `rainMmLast7d`, `tileInstalled`, and `nitrogenProcessFlux` to `FieldObservation` (`observe.ts:173-190`) and populate them in the builder at `observe.ts:672-707` from the same fields the soil flux uses.
- Return `soilTrafficabilityReason(field.soil)` from `get_field_status` (`observability.ts:94`) and include it in any work-order rejection for a wet/frozen field.
- Add a `nitrogenLossAlerts()` source to `buildObservation` (`observe.ts:935-969`) that surfaces denitrification/leaching days with an `enablingTool` for re-fertilization or drainage control.
- Fix the unit mismatch in the soil-test waterlogging check by comparing `waterMm` to `0.9 * saturation * 1000` rather than comparing `waterMm/1000` to the saturation fraction.

## Evidence

Source-verified: `observe.ts:173-190,672-707,694-696,935-969`; `observability.ts:94,158-189`; `observe.ts:412-481` (tool registry); `field-work.ts:676-866,1458-1526`; `soil-test.ts:245-296`; `soil.ts:88-132,322-326,342,448-456`; `agronomy.ts:789-799`. Runtime dispatcher probe unavailable (environment EIO), see folder README.
