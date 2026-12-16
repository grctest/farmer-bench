# Dryland water-stress farmer - environmental readiness audit

Lens: dry spells create stage-weighted ET deficits that cut rainfed yield, with
no irrigation rescue. Fixed seed, 365 days, public tools.

Evidence labels: **source-verified**, **committed-artifact**,
**runtime-probed**, **historical**. No full-season run or provider was executed.

## Documents

| Stage | Document |
|---|---|
| 1 | [01-orientation.md](01-orientation.md) |
| 2 | [02-water-balance.md](02-water-balance.md) |
| 3 | [03-deficit-formation.md](03-deficit-formation.md) |
| 4 | [04-stage-weighted-ky.md](04-stage-weighted-ky.md) |
| 5 | [05-rainfed-isolation.md](05-rainfed-isolation.md) |
| 6 | [06-harvest-settlement.md](06-harvest-settlement.md) |
| 7 | [07-profit.md](07-profit.md) |
| - | [findings-and-fixes.md](findings-and-fixes.md) |

## Verdict

The rainfed drought chain is live: soil water is stepped by infiltration/ET/
drainage, the Ky table is stage-weighted, and the deficit factor settles into
yield. The `irrigated` flag is not inert - it is a sticky season-long boolean
that cuts potential ET by 15% after a single irrigation, and Kc ignores crop
identity. One High, three Medium, two Low.

## Key sources

`src/farmbench/engine/yield.ts#WATER_STRESS_KY`, `#etDeficitYieldFactor`,
`#waterStressFactor`, `#waterStressStageFor`, `#kyForCropStage`;
`src/farmbench/engine/soil.ts#waterStress`, `#updateSoilWithFlux`;
`src/farmbench/engine/agronomy.ts#createAgronomySystem`,
`#etWaterQualityFactor`, `#etWaterQualityCounterfactual`,
`#waterStressKyDiagnostics`; `src/farmbench/engine/weather.ts#cropCoefficient`;
`lat.md/crops.md#Yield and harvest`, `lat.md/weather.md#Field weather`.
