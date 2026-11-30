# Gate 02 — Immediate and stateful

The first hazard changes persisted crop, soil, water, herd, structure, work-order, or event state.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Hail damage | swath-intensity damage persisted per field | src/farmbench/engine/weather.ts#hailDamageForField |
| Swath intensity | sub-field swath factor computed | src/farmbench/engine/weather.ts#hailSwathIntensity |
| Swath geometry | day swath resolved on spatial grid | src/farmbench/engine/spatial/weather-field.ts#hailSwathForDay |
| Frost gate | harvest gate enforced per field | src/farmbench/engine/water-operations.ts#frostHarvestGateForField |
| Soil flux | infiltration and runoff update soil | src/farmbench/engine/soil.ts#updateSoilWithFlux |
| Trafficability | wet fields gate field work | src/farmbench/engine/soil.ts#isTrafficable |
| Tile blowout | storm blowout applied to drainage | src/farmbench/engine/tile-drainage.ts#applyTileBlowout |
| Pipe burst | unwinterised freeze bursts pipe | src/farmbench/engine/water-rights.ts#burstPipeOutcome |
| Pest pressure | weather-driven pressure advanced | src/farmbench/engine/pests.ts#advancePestPressure |
| Work order | field completion consumes weather truth | src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion |

Verdict: Pass

Evidence class: source-verified
