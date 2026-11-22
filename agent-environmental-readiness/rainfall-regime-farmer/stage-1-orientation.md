# Stage 1 — Orientation

The agent starts a fixed-seed year and asks: what climate regime am I in, what water is in the soil, and what is the weather outlook? The read surface is live but thin: `get_field_status` shows a real water baseline, `get_climate` is reachable, and `get_weather_forecast` works — yet in a 365-day run the climate tool returns an empty regime and no tool shows recent rain or an anchor comparison, so the persona cannot orient on precipitation structure.

## What works

- `get_field_status` / `get_fields` are live reads. `FieldObservation` (`src/farmbench/engine/observe.ts:173-190`) exposes `id`, `acres`, `trafficable`, `soilWaterMm`, `soilTemperatureC`, `gddAccrued` and crop `id`/`stage`; the builder is at `observe.ts:667-707` and the tools are in `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`. [[lat.md/tool-catalog#Tool catalog#Observation and memory]]
- Soil water is a real simulated baseline, not a constant: `updateSoilWithFlux` feeds `localWeather.precipMm / 4` into `field.soil.waterMm` each tick (`src/farmbench/engine/agronomy.ts:694-702`), starting from `fieldCapacityMm * 0.7` (`soil.ts:189`). [[lat.md/crops#Crops and soil#Soil]]
- `get_climate` is a registered, phase-`*`, read-only tool (`src/farmbench/tools/registry/advanced-systems.ts:1614-1645`, registered at `:1720`) that reports `regime`, `history`, the matching catalog `definition`, and `lastUpdate*` from `state.climate`.
- `get_weather_forecast` is reachable and returns up to seven daily points with confidence intervals (see [stage 2](stage-2-regime-and-forecast-read.md)).
- `get_observation` publishes work orders, notices, deadlines and opportunities from `buildObservation` (`observe.ts#buildObservation`; [[lat.md/tools#Agent tools#Observations]]).

## What is broken or missing for an AI agent

- **`get_climate` returns an empty regime in a single-year run.** `advanceClimateState` deliberately returns `undefined` for `yearIndex === 0` with no active regime (`weather.ts:554-580`), and `climateRegimeForYear(seed, 0)` is hard-coded to `'neutral'` (`weather.ts:410`). `get_climate` therefore reports `regime: null`, `history: []`, `definition: null` (`advanced-systems.ts:1632-1642`). The persona's "expected regime" is absent by construction; the wet regime's ×1.45 precipitation (`weather.ts:624-629`) never applies to the scored year.
- **No recent-rain or realized-precipitation readout.** `FieldObservation` (`observe.ts:173-190`) has `soilWaterMm` but no `rainMmLast24h`/`rainMmLast48h`/`seasonPrecipMm`, and `buildObservation` has no weather/precipitation alert source (its ~30 sources are at `observe.ts:936-973`). The agent sees the *state* but not the *event* — it cannot tell a rain band from a week-old irrigation.
- **No regime or anchor signal with an enabling tool.** Neither `AMES_ANCHOR` nor `amesPrecipitationAnchorGapMm` (`calibrated-weather.ts:17-30,38-40`) is reachable through observation or any tool; the gap helpers are test-only. [[lat.md/tool-domains#Tool domains#Schema fallbacks]] explains why a text-only agent cannot infer an unexposed value from the generated schemas.
- **The trafficability reason is dead.** `soilTrafficabilityReason` (`soil.ts:322-326`, alias `trafficabilityReason` at `:342`) has no production caller, so the agent gets a boolean `trafficable` but never `'saturated'` vs `'frozen'`.

## How to fix

- Let a single-year run carry an explicit regime (or add a `--regime wet|dry|neutral` scenario setting) so `get_climate` reports something actionable; keep year-zero neutrality only for the canonical golden opening.
- Add `rainMmLast24h`, `rainMmLast48h`, `seasonPrecipMm`, `amesAnchorGapMm` and `trafficabilityReason` to `FieldObservation` (`observe.ts:173-190`) and populate them in the builder (`observe.ts:667-707`) from a bounded per-field rain accumulator fed by `weatherForRunDay`.
- Add a `climateAlerts()`/`rainBandAlerts()` source to `buildObservation` (`observe.ts:936-973`) carrying `enablingTool` values for the planning actions, so a rain band surfaces before fieldwork is committed.
- Return `soilTrafficabilityReason(field.soil)` from `get_field_status` and in work-order rejection data.

## Evidence

Source-verified: `advanced-systems.ts:1614-1645,1720`; `weather.ts:410,554-580,956-971`; `observe.ts:173-190,667-707,936-973`; `soil.ts:189,322-326,342`; `agronomy.ts:694-702`; `calibrated-weather.ts:17-30,38-40`. Runtime dispatcher probe unavailable (environment EIO), see folder README.
