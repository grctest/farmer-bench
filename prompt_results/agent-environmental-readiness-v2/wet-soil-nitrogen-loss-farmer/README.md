# Wet-soil nitrogen loss farmer - environmental readiness audit

Lens: saturated warm soils mineralize, denitrify and leach nitrate, so
rainfall-driven N loss rewrites the fertility budget. Fixed seed, 365 days,
public tools.

Evidence labels: **source-verified**, **committed-artifact**,
**runtime-probed**, **historical**. No full-season run or provider was executed.

## Documents

| Stage | Document |
|---|---|
| 1 | [01-soil-n-orientation.md](01-soil-n-orientation.md) |
| 2 | [02-weather-mineralization.md](02-weather-mineralization.md) |
| 3 | [03-denitrification-leaching.md](03-denitrification-leaching.md) |
| 4 | [04-drainage-interaction.md](04-drainage-interaction.md) |
| 5 | [05-mass-balance.md](05-mass-balance.md) |
| 6 | [06-yield-profit.md](06-yield-profit.md) |
| - | [findings-and-fixes.md](findings-and-fixes.md) |

## Verdict

The N cycle is real and reconciled: `updateSoilWithFlux` moves water, mineralizes
active organic N, denitrifies and leaches nitrate, and asserts
`nutrientMassBalance` on every call. The process rates are daily rates applied
on every quarter-day tick (4x/day) and tile drainage is applied at a full day's
capacity each quarter-day, so loss magnitudes are inflated. Wet-spring retention
is advisory only and its rain input defaults to zero. Two High, two Medium, two
Low.

## Key sources

`src/farmbench/engine/soil.ts#updateSoilWithFlux`,
`#dailyNitrogenMineralizationKgHa`, `#dailyDenitrificationLossKgHa`,
`#nitrateLeachingKgHa`, `#nutrientMassBalance`, `#SOIL_NITROGEN_BASELINES`;
`src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil`;
`src/farmbench/engine/tile-drainage.ts#dailyTileDrainageMm`,
`#tileDrainageForSoilWater`; `src/farmbench/engine/nutrient-timing.ts#wetSpringRetention`,
`#wetSpringRetentionFromHistory`; `src/farmbench/tools/work-order-planning.ts#fallNitrogenOrderCheck`;
`lat.md/crops.md#Soil`, `lat.md/nutrient-herd-detail.md#Timing and retention`.
