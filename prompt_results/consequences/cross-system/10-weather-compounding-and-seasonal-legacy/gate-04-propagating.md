# Gate 4 - Propagating

**Verdict: PASS**

- Evidence class: source-verified for the entry points; committed-artifact for spatial detail.
- Field to soil/water: `settleFieldWeatherAndSoil` feeds `updateSoilWithFlux`, tile drainage (`src/farmbench/engine/tile-drainage.ts#tileDrainageForSoilWater`), and pond depth (`#pondDepthMmForField`).
- Swath to neighbouring fields: `src/farmbench/engine/spatial/weather-field.ts#hailSwathForDay`, `#cellWeatherInputs`; `src/farmbench/engine/weather.ts#hailSwathIntensity` places a seeded band and returns 0 outside it.
- Weather to pests: `src/farmbench/engine/pests.ts#advancePestPressure` -> rotation pathogen/weed pressure (`src/farmbench/engine/crop-quality.ts#rotationPathogenPressure`, `#rotationWeedPressure`).
- Weather to livestock: `src/farmbench/engine/livestock-ration.ts#heatIntakeFactor`; `src/farmbench/engine/livestock-reserves.ts#waterFreezeFraction`; `src/farmbench/engine/livestock-depth.ts#HEAT_DANGER_THI`.
- Weather to perennials: `src/farmbench/engine/perennial-blocks.ts#perennialBlockFactor`, `#blockWinterInjuryPctForCold`.
- Weather to work windows: `src/farmbench/engine/work-windows.ts#assessWorkWindow`.
