# Dryland water-stress farmer - environmental readiness audit (re-audit)

Lens: dry spells create stage-weighted ET deficits that cut rainfed yield, with
no irrigation rescue. Fixed seed, 365 days, public tools.

Evidence labels: **source-verified**, **committed-artifact**,
**runtime-probed**, **historical**. This re-audit used source reading and repo
artifacts only - **no runtime probe, season run or test execution was
performed** (operator compute limit), so nothing here is labelled
runtime-probed.

Re-audit context: the tree carries uncommitted remediation. The prompt author's
claim summary was checked against current `src/`; the previous report was
treated as stale in both directions.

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

The rainfed drought chain works only for whole-field stands. In the canonical
opening every field carries zones (`SPATIAL_DEFAULTS.zonesEnabled: true`),
planting and harvest fan out per zone, and the agronomy zone tick supplies no
water-quality channel - so zone stands settle harvest with `waterQuality: 1`
and the stage-weighted ET-deficit mechanic is bypassed in the default run
(Critical). Where it does run (whole-field stands), Kc scales only the
ET-potential denominator while actual ET is capped at reference `et0`, so a
wet flowering field shows a phantom deficit (High); and the `irrigated` flag is
season-sticky, double-counts irrigation, and can be flipped by a zero-volume
`water_round` chore (High). Three drought notions are still applied
inconsistently, no days-to-stress view exists, and the published ET numbers are
derived rather than settled.

Counts: **1 Critical, 2 High, 7 Medium, 4 Low**. Of the six previous findings:
**0 resolved, 0 partially resolved, 6 still present**. Eight findings are new.

The prompt note's "[High] the `irrigated` flag remains inert" is contradicted by
source: the flag is read in the tick and the 0.85 branch is live on whole-field
stands. Its "W-03 resolved" claim is verified only for `cropCoefficient` being
consumed in the ET path; the function still ignores `cropId` (M1).

## Key sources

`src/farmbench/engine/yield.ts#WATER_STRESS_KY`, `#etDeficitYieldFactor`,
`#waterStressFactor`, `#waterStressStageFor`, `#kyForCropStage`;
`src/farmbench/engine/soil.ts#waterStress`, `#updateSoilWithFlux`;
`src/farmbench/engine/agronomy.ts#createAgronomySystem`,
`#etWaterQualityFactor`, `#etWaterQualityCounterfactual`,
`#waterStressKyDiagnostics`; `src/farmbench/engine/weather.ts#cropCoefficient`;
`src/farmbench/engine/crop-zones.ts#advanceZoneTick`;
`src/farmbench/engine/crop-zone-commit.ts#settleZonedHarvest`;
`src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil`;
`lat.md/crops.md#Yield and harvest`, `lat.md/weather.md#Field weather`,
`lat.md/spatial-realism.md`.
