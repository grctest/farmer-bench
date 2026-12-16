# Livestock heat-load farmer - environmental readiness audit

Lens: rising tMax and heat load cutting intake, gains, milk and fertility, and
how shade, cooling and shelter mitigate it. Fixed seed, 365 days, public tools.

Evidence labels: **source-verified**, **committed-artifact**,
**runtime-probed**, **historical**. No full-season run or provider was executed.

## Documents

| Stage | Document |
|---|---|
| 1 | [01-orientation.md](01-orientation.md) |
| 2 | [02-thermal-band-detection.md](02-thermal-band-detection.md) |
| 3 | [03-intake-ration-response.md](03-intake-ration-response.md) |
| 4 | [04-shelter-mitigation.md](04-shelter-mitigation.md) |
| 5 | [05-fertility.md](05-fertility.md) |
| 6 | [06-hazards.md](06-hazards.md) |
| 7 | [07-profit.md](07-profit.md) |
| - | [findings-and-fixes.md](findings-and-fixes.md) |

## Verdict

Heat load is live: thermal bands drive mortality/health penalties, shelter
mitigation is applied in the Night tick, intake factors reach ration and
production, and tMax reaches conception on AI, natural and timed-AI paths.
Weak points: two heat-fertility formulas across paths, a possible double
intake penalty on unmanaged layers, and `heatFertilityFactor` itself is
barrel-only. One High, three Medium, two Low.

## Key sources

`src/farmbench/engine/livestock-ration.ts#heatIntakeFactor`,
`#thermalBandsForDay`, `#shelterThermalRelief`, `#mitigateThermalLoad`,
`#heatFertilityFactor`, `#conceptionProbability`;
`src/farmbench/engine/livestock-breeding.ts#thiConceptionPenalty`,
`#gestationLossProbability`; `src/farmbench/engine/livestock-tick.ts` (lines
220-260, 872); `src/farmbench/engine/advanced-reproduction.ts` (line 283);
`lat.md/livestock-systems.md#Nutrition and growth`,
`lat.md/nutrient-herd-detail.md#Body condition and hazards`.
