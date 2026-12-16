# Sunlight day-length farmer - environmental readiness audit

Lens: solar radiation and day length as pacemakers - GDD, photoperiod and
vernalization deciding whether light and thermal time actually pace development.
Fixed seed, 365 days, public tools.

Evidence labels: **source-verified**, **committed-artifact**,
**runtime-probed**, **historical**. No full-season run or provider was executed.

## Documents

| Stage | Document |
|---|---|
| 1 | [01-orientation.md](01-orientation.md) |
| 2 | [02-planting-thermal-time.md](02-planting-thermal-time.md) |
| 3 | [03-gdd-accumulation.md](03-gdd-accumulation.md) |
| 4 | [04-vernalization.md](04-vernalization.md) |
| 5 | [05-photoperiod.md](05-photoperiod.md) |
| 6 | [06-development-pacing.md](06-development-pacing.md) |
| 7 | [07-profit.md](07-profit.md) |
| - | [findings-and-fixes.md](findings-and-fixes.md) |

## Verdict

GDD is real thermal time (Tmin/Tmax with base and upper cutoff), solar modifies
it, vernalization and photoperiod gate the long-day class, and stage transitions
drive quality, pest and harvest timing. The critical caveat stands: a
light-sensitive crop cannot mature in-year on seed 1, and there is no
light-driven counterfactual lens. One Critical, two Medium, two Low.

## Key sources

`src/farmbench/engine/phenology.ts#gddForDay`, `#stageForGdd`,
`#stageForStandGdd`, `#photoperiodFactor`, `#vernalizationProgress`,
`#solarGddModifier`, `#VERNALIZATION_REQUIRED_CHILLING_HOURS`;
`src/farmbench/engine/agronomy.ts#dayLengthHours`, `#quarterlyCropGdd`,
`#photoperiodResponseClassForStand`, `#createAgronomySystem`;
`src/farmbench/engine/calibrated-weather.ts#AMES_ANCHOR`;
`src/farmbench/engine/weather.ts#DailyWeather`;
`lat.md/crops.md#Crop development`.
