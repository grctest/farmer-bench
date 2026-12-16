# Drought-heat-at-bloom farmer - environmental readiness audit

Lens: dry hot regimes desiccate nectar and extreme heat at anthesis blasts
pollination. Fixed seed, 365 days, public tools.

Evidence labels: **source-verified**, **committed-artifact**,
**runtime-probed**, **historical**. No full-season run or provider was executed.

## Documents

| Stage | Document |
|---|---|
| 1 | [01-orientation.md](01-orientation.md) |
| 2 | [02-regime-application.md](02-regime-application.md) |
| 3 | [03-nectar-desiccation.md](03-nectar-desiccation.md) |
| 4 | [04-anthesis-heat.md](04-anthesis-heat.md) |
| 5 | [05-pollination-contracts.md](05-pollination-contracts.md) |
| 6 | [06-harvest-grade.md](06-harvest-grade.md) |
| 7 | [07-profit.md](07-profit.md) |
| - | [findings-and-fixes.md](findings-and-fixes.md) |

## Verdict

Regimes really shift weather, drought desiccates nectar through a bounded
factor, and flowering heat is live in the crop kill/quality path. But anthesis
heat never reaches the bees (pollination, honey, colony health), and the apiary
drought ladder is local rather than the shared state authority. One High, two
Medium, two Low.

## Key sources

`src/farmbench/engine/weather.ts#applyClimateRegime`;
`src/farmbench/engine/bees.ts#updateColony` (lines 1123, 1288-1315);
`src/farmbench/engine/apiary-quality.ts#forageIndex`,
`#droughtDesiccationFactor`, `#DROUGHT_DEARTH_SEVERITY`;
`src/farmbench/engine/timing-curves.ts#FLOWERING_HEAT_RULES`,
`#floweringHeatYieldFactor`; `src/farmbench/engine/crop-kill-gates.ts#evaluateCropKillGates`;
`src/farmbench/engine/calibrated-weather.ts#CALIBRATED_EXTREMES`;
`lat.md/weather.md#Climate regimes`.
