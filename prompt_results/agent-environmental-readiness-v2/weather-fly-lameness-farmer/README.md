# Weather-fly-lameness farmer - environmental readiness audit

Lens: hot months drive fly-strike, wet months drive footbath and lameness
pressure, and shearing gives heat and fly relief. Fixed seed, 365 days, public
tools.

Evidence labels: **source-verified**, **committed-artifact**,
**runtime-probed**, **historical**. No full-season run or provider was executed.

## Documents

| Stage | Document |
|---|---|
| 1 | [01-orientation.md](01-orientation.md) |
| 2 | [02-fly-pressure.md](02-fly-pressure.md) |
| 3 | [03-lameness-pressure.md](03-lameness-pressure.md) |
| 4 | [04-shearing.md](04-shearing.md) |
| 5 | [05-hygiene.md](05-hygiene.md) |
| 6 | [06-condition.md](06-condition.md) |
| 7 | [07-profit.md](07-profit.md) |
| - | [findings-and-fixes.md](findings-and-fixes.md) |

## Verdict

Fly season, wet-month footbath pressure, shearing relief and paid hygiene are
all real. The serious defect: a footbath-only parasite programme makes the
herd's programme "present but inactive", which suppresses the fly-strike
hazard, the no-FEC penalty and the separate lameness leg at once - one cheap
action disables every husbandry penalty. One High, two Medium, two Low.

## Key sources

`src/farmbench/engine/livestock-husbandry.ts#programmePenalties`,
`#shearReliefActive`, `#SHEAR_HEAT_RECOVERY_SHARE`, `#FLY_WINDOW_DAYS`,
`#FLY_SEASON_MIN_TEMP_C`, `#isFlySeason`, `#lamenessScoreForHerd`;
`src/farmbench/engine/predation.ts#checkBarnHygiene`;
`src/farmbench/engine/livestock-depth.ts#bodyConditionScore`;
`src/farmbench/tools/livestock/registry-livestock-parasites.ts#handleParasiteActions`;
`src/farmbench/engine/weather.ts#dailyWeather`;
`lat.md/livestock-systems.md#Welfare and husbandry`.
