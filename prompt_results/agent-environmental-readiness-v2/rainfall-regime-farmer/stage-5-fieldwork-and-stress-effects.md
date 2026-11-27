# Stage 5 — Fieldwork and stress effects

**Verdict: FUNCTIONAL — rain changes real daily work windows and crop water stress.**

- Fieldwork gating: `src/farmbench/engine/agronomy.ts:955-970` sets `trafficable = !floodActive && (isTrafficable(soil) || tileReopensField(...))`. `isTrafficable` (`src/farmbench/engine/soil.ts:630-632`) uses `soilTrafficabilityReason` (`:462-472`): frozen < 2 °C, available-water fraction ≥ 0.85, or WFPS ≥ 0.75 blocks work. Rain reaches soil water via `settleFieldWeatherAndSoil` (`src/farmbench/engine/agronomy-field-weather.ts:249-272`).
- Work windows combine trafficability with smoke/lightning (`src/farmbench/engine/work-windows.ts#assessWorkWindow`), surfaced in `buildObservation` (`observe-views.ts:1485-1494`).
- Crop stress: the live water channel is the stage-weighted ET-deficit path (`src/farmbench/engine/yield.ts#WATER_STRESS_KY`, `#etDeficitYieldFactor`) consumed at `agronomy.ts:1245-1255` and `:1432-1435`; `src/farmbench/engine/soil.ts#waterStress` (`:620-627`) is only an advisory/legacy read (callers: `agronomy.ts:1435` legacyWaterQuality, `automation.ts:409`, spatial cell tick), not the settlement multiplier. `lat.md/crops.md#Yield and harvest` explicitly marks `waterStressFactor` advisory.
- **Note:** `lat.md/weather.md#Work windows` describes the wet gate as "~95% field capacity"; current source uses 0.85 plant-available-water fraction **or** 0.75 WFPS (`soil.ts:400-411`), so the prose is stale but the mechanism is stricter and live.

Design intent: `lat.md/crops.md#Crop development`, `#Yield and harvest`; `lat.md/land-water.md#Drainage`.
