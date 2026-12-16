# Stage 5 - Fieldwork and stress effects

## What works (source-verified)

- Rain reaches soil at quarter-day scale: precipitation and `et0` are divided by
  four in the agronomy pass (`lat.md/weather.md#Field weather`; source
  `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil`),
  with `et0` raised 1.5x under drought.
- Trafficability gates field work from real soil state:
  `src/farmbench/engine/soil.ts#soilTrafficabilityReason` (frozen < 2 C,
  saturated above the available-water/WFPS threshold), consumed by the
  scheduler and by `assessWorkWindow`
  (`src/farmbench/engine/work-windows.ts#assessWorkWindow`), which emits
  `TRAFFICABILITY` with an enabling tool.
- Water stress is priced through the ET-deficit path:
  `src/farmbench/engine/yield.ts#etDeficitYieldFactor` with stage Ky from
  `#WATER_STRESS_KY`, fed by `src/farmbench/engine/agronomy.ts#etWaterQualityFactor`;
  `#waterStressKyDiagnostics` is the agent-facing readout.
- Ponding/waterlogging has its own gates (`DROWN_WFPS`, `DROWN_POND_MM` in
  `src/farmbench/engine/crop-kill-gates.ts#evaluateCropKillGates`) and a
  waterlogging stress factor.
- Tile drainage is the real relief: `src/farmbench/engine/tile-drainage.ts#dailyTileDrainageMm`
  feeds `src/farmbench/engine/soil.ts#updateSoilWithFlux`, and
  `#drainageTrafficabilityGain` reopens drained fields sooner.

## Gaps for an agent

- The Ky diagnostics and the work-window verdict are separate reads; nothing
  joins "expected rain band" to "this field will be untrafficable for N days".
  The agent must chain forecast + soil + tile by itself (design gap).
- In the shipped seed profiles non-trafficable days are mostly freeze-driven
  because the wet threshold is rarely reached (`lat.md/weather.md#Work windows`),
  so the rain-to-trafficability link is weaker in practice than the model
  suggests (historical, from docs).

## Verdict

**Exposed, reachable and functional**: rain changes soil water, stress, ponding
and trafficability through real engine paths.
