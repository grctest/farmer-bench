# Livestock cold-winter ration farmer - environmental readiness audit

Lens: cold winter and wind-chill raising feed demand, bedding need and dangerous
wind-chill, with winter housing and rations deciding survival. Fixed seed, 365
days, public tools.

Evidence labels: **source-verified**, **committed-artifact**,
**runtime-probed**, **historical**. No full-season run or provider was executed.

## Documents

| Stage | Document |
|---|---|
| 1 | [01-orientation.md](01-orientation.md) |
| 2 | [02-cold-uplift.md](02-cold-uplift.md) |
| 3 | [03-winter-ration-housing.md](03-winter-ration-housing.md) |
| 4 | [04-bedding.md](04-bedding.md) |
| 5 | [05-wind-chill-danger.md](05-wind-chill-danger.md) |
| 6 | [06-reserves-mortality.md](06-reserves-mortality.md) |
| 7 | [07-profit.md](07-profit.md) |
| - | [findings-and-fixes.md](findings-and-fixes.md) |

## Verdict

Cold uplifts, winter rations, bedding multipliers and wind-chill danger are all
real and wired into the Night tick and reserves. The serious defect is that
confined housing is silently assumed to have heated water, so the paid trough
heater is bypassed; the herd status is also regime-blind. One High, two Medium,
two Low.

## Key sources

`src/farmbench/engine/grazing.ts#RUMINANT_COLD_UPLIFT`,
`#MONOGASTRIC_COLD_UPLIFT`, `#winterRationForHousing`,
`#WINTER_BEDDING_MULTIPLIER`; `src/farmbench/engine/livestock-depth.ts#coldStressIndex`,
`#stressIsDangerous`, `#COLD_DANGER_WINDCHILL_C`;
`src/farmbench/engine/livestock-tick.ts` (lines 228-250, 1078, 1358-1411);
`src/farmbench/engine/livestock-reserves.ts#reserveCoverageDays`,
`#dailyMortality`, `#waterFreezeFraction`;
`lat.md/livestock-systems.md#Nutrition and growth`,
`lat.md/nutrient-herd-detail.md#Reserves and mortality`.
