# Soil-texture water physics farmer - environmental readiness audit

Lens: inherent texture sets field capacity, wilting point, infiltration and
hydraulic conductivity, changing irrigation need and drought risk. Fixed seed,
365 days, public tools.

Evidence labels: **source-verified**, **committed-artifact**,
**runtime-probed**, **historical**. No full-season run or provider was executed.

## Documents

| Stage | Document |
|---|---|
| 1 | [01-texture-orientation.md](01-texture-orientation.md) |
| 2 | [02-rain-infiltration.md](02-rain-infiltration.md) |
| 3 | [03-water-holding-stress.md](03-water-holding-stress.md) |
| 4 | [04-trafficability-irrigation.md](04-trafficability-irrigation.md) |
| 5 | [05-yield-profit.md](05-yield-profit.md) |
| - | [findings-and-fixes.md](findings-and-fixes.md) |

## Verdict

Texture really drives the water limits (FC/WP per texture), infiltration is
texture- and organic-matter-limited and now reaches live soil water at six-hour
flux, stress is consumed by the ET-deficit path, and soil class prices harvest
at settlement. Weak points: the readout carries no evidence/provisional flag
for texture-derived values, opening texture is always loam regardless of soil
class, and the stress index and Ky path are two notions that can disagree. No
High; three Medium, two Low.

## Key sources

`src/farmbench/engine/soil.ts#createSoil`, `#fieldCapacityMmForTexture`,
`#wiltingPointMmForTexture`, `#infiltrationCapacityMm`,
`#hydraulicConductivityMmPerHour`, `#waterStress`;
`src/farmbench/engine/soil-grading.ts#soilClassYieldMultiplier`;
`src/farmbench/engine/crop-completion.ts` line 808;
`src/farmbench/engine/agronomy.ts#waterStressKyDiagnostics`;
`lat.md/crops.md#Soil`, `lat.md/land-water.md#Water rights`.
