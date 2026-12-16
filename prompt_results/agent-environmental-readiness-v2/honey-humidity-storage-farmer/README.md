# Honey-humidity-storage farmer - environmental readiness audit

Lens: warm humid storage downgrades honey and cool storage crystallizes it,
while residue holds force processing. Fixed seed, 365 days, public tools.

Evidence labels: **source-verified**, **committed-artifact**,
**runtime-probed**, **historical**. No full-season run or provider was executed.

## Documents

| Stage | Document |
|---|---|
| 1 | [01-orientation.md](01-orientation.md) |
| 2 | [02-harvest-capacity.md](02-harvest-capacity.md) |
| 3 | [03-storage-conditions.md](03-storage-conditions.md) |
| 4 | [04-weather-linkage.md](04-weather-linkage.md) |
| 5 | [05-residue-holds.md](05-residue-holds.md) |
| 6 | [06-sale-grade.md](06-sale-grade.md) |
| 7 | [07-profit.md](07-profit.md) |
| - | [findings-and-fixes.md](findings-and-fixes.md) |

## Verdict

Grade responds to storage climate at Night (ambient weather feeds a running
average), suitability rules and extraction capacity are real, and residue holds
gate sales. The `dry_storage` tool is still caller-climate-driven, regrades all
lots, and broadcasts one climate to every colony; the residue read still probes
a non-existent apiary-level field. One High, three Medium, two Low.

## Key sources

`src/farmbench/engine/apiary-quality.ts#honeyGrade`, `#dryStorageSuitability`,
`#apiaryStorageQuality`, `#advanceHoneyStorage`, `#harvestCapacity`,
`#HONEY_EXTRACTION_KG_PER_WORKER_DAY`;
`src/farmbench/tools/livestock/registry-livestock-bees-storage.ts#manageBeesStorage`;
`src/farmbench/engine/bees-winter-storage.ts#settleApiaryWinterAndStorage`;
`src/farmbench/engine/weather.ts#relativeHumidityForDay`;
`src/farmbench/engine/food-safety.ts#apiarySaleBlocked`;
`lat.md/livestock.md#Apiary`.
