# Soil-texture water physics farmer - environmental readiness audit (re-audit)

Lens: inherent soil texture sets field capacity, wilting point, infiltration and
hydraulic conductivity, changing irrigation need and drought risk. Fixed seed,
365 days, public tools.

Evidence labels: **source-verified**, **committed-artifact**,
**runtime-probed**, **historical**. This is a static re-audit after
remediation: no runtime probe was run - no full-season run, no test suite, no
`bun run check`, and no live model provider.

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

Texture still really drives water limits: `createSoil` derives field capacity
(120/200/260 mm) and wilting point (40/80/110 mm) per texture, and those values
gate irrigation retention, trafficability and the stress channels. Parcel
acquisition now derives texture from soil class (`soilTextureForClass`) instead
of every field being loam, and the turn observation publishes texture, field
capacity, wilting point, hydraulic conductivity and infiltration capacity
(`observe-views.ts` 3641-3657); `get_field_status` publishes texture and water
state but not the limits themselves.

The re-audit does not support the claim that texture-limited infiltration is
consequential. The single production soil-water caller passes `hours: 6` for a
quarter-day flux whose rain is already `daily/4`, so the infiltration cap is
`Ks x 48 mm/day`; against a 150 mm/day weather cap (217 mm/day in a wet regime)
only clay can ever bind, and loam would need >1,000 mm/day. The remaining
texture signal in runoff-driven processes is also discarded: the runoff depth
handed to P/K runoff, waterway sediment and pond depth is
`max(gross rain, flux runoff)`, which is always gross rain. The water-stress
readout is a composite of the legacy available-water fraction and the Ky ET
factor published under the name `etDeficitFactor`, while `waterStressKy` is a
Ky coefficient (0 for unsupported crops), not a stress.

Re-audit of the previous report's five findings: 0 resolved, 2 partially
resolved (M2, L2), 3 still present (M1, M3, L1). New findings: 1 High, 7
Medium, 8 Low. No Critical.

## Key sources

`src/farmbench/engine/soil.ts#createSoil`, `#CAPACITY`, `#WILTING`,
`#hydraulicConductivityMmPerHour`, `#infiltrationCapacityMm`,
`#organicMatterWaterRetentionBonusMm`, `#updateSoilWithFlux`,
`#waterStress`, `#slopePctForField`, `#coverFractionForField`;
`src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil`;
`src/farmbench/engine/agronomy.ts#etWaterQualityFactor`,
`#waterStressKyDiagnostics`, `#etWaterQualityCounterfactual`;
`src/farmbench/engine/yield.ts#WATER_STRESS_KY`, `#etDeficitYieldFactor`,
`#waterStressFactor`;
`src/farmbench/engine/water-rights.ts#checkIrrigationFeasibility`,
`#applyIrrigateCompletion`, `#IRRIGATION_STAGE_WEIGHTS`;
`src/farmbench/engine/soil-grading.ts#soilClassYieldMultiplier`;
`src/farmbench/tools/registry/leases.ts#soilTextureForClass`;
`src/farmbench/tools/registry/land-auctions.ts#soilTextureForClass`;
`lat.md/crops.md#Soil`, `lat.md/land-water.md#Water rights`,
`lat.md/weather.md#Work windows`.
