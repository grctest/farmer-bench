# Stage 5 — Fieldwork and stress effects

**Design intent.** `lat.md/land-water.md#Drainage` and `lat.md/crops.md#Crop development` say rain-driven trafficability and crop water stress change daily decisions; the previous audit claimed these gates were unreachable.

**Exposed / reachable / functional**

- `settleFieldWeatherAndSoil` (`src/farmbench/engine/agronomy-field-weather.ts:34-249`) feeds each field's `localWeather.precipMm` into `updateSoilWithFlux` (`:203-211`), so realized rain changes soil water, runoff, WFPS and N flux every tick.
- Trafficability is recomputed per field in `createAgronomySystem` (`src/farmbench/engine/agronomy.ts:721-731`) through `isTrafficable` (`src/farmbench/engine/soil.ts:575`) plus `tileReopensField`; it is published in `get_field_status`/observation and hard-gates work orders with a priced `trafficOverride` (`lat.md/scheduler.md:11`).
- Water stress reaches yield via `etWaterQualityFactor` / stage-weighted `WATER_STRESS_KY` (`agronomy.ts:1138-1154`, `lat.md/crops.md:23`).

**Broken / missing for an AI agent**

- The 0.95 field-capacity trafficability threshold (`soil.ts#TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION` :400) is rarely reached for the standard loam opening; `lat.md/weather.md:35` itself notes non-trafficable days are freeze-driven. Rain-driven work stoppages are therefore much rarer than the calibrated regime implies.
- The regime multiplier is applied in two shapes: `applyClimateRegime` (fixed factors, `weather.ts:982-1064`) for a fresh regime vs `applyClimateRegimeState` (severity-scaled, `:1401-1455`) for a persisted regime; the agent sees only the resulting weather, not which path applied.

**Fix.** Calibrate the wet trafficability threshold against the live water distribution (or add per-texture thresholds) so wet spells actually block fieldwork, and publish the active regime's applied multipliers in the observation.
