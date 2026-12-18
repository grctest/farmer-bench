# Livestock cold-winter ration farmer - environmental readiness audit (re-audit)

Lens: cold winter and wind-chill raising feed demand, bedding need and
dangerous wind-chill, with winter housing and rations deciding survival.
Fixed seed, 365 days, public tools. Re-run after remediation against the
current `src/`.

Evidence labels: **source-verified**, **committed-artifact**,
**runtime-probed**, **historical**. This audit is **static** - no test, check
chain or full-season run was executed, so nothing here is runtime-probed.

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

Cold uplifts, winter rations, bedding demand, wind-chill danger and reserve
mortality are real and wired into the Night tick. The serious defects are in
the water-heating seams: a caller flag or a one-off thaw permanently and
free of charge marks a herd heated, and five different readers disagree about
whether a trough is heated, so a paid paddock heater or ice-breaking round
is ignored at Night. Housing economics are published but not settled, and
winter reserve cover is computed at summer need. Of 17 open findings, 2 are
High, 8 Medium and 7 Low (13 are new, 4 carried from the previous audit).
Prior M1 (regime-blind herd status) is resolved, prior H1 is partially
resolved, and prior M2/L1/L2 remain. No Critical.

## Key sources

`src/farmbench/engine/grazing.ts#RUMINANT_COLD_UPLIFT`,
`#MONOGASTRIC_COLD_UPLIFT`, `#winterRationForHousing`,
`#WINTER_BEDDING_MULTIPLIER`; `src/farmbench/engine/livestock-depth.ts#coldStressIndex`,
`#stressIsDangerous`, `#COLD_DANGER_WINDCHILL_C`;
`src/farmbench/engine/livestock-tick.ts` (water/cold 228-307, ration
1348-1413, settlement 1560-1655); `src/farmbench/engine/livestock-reserves.ts`
`#reserveCoverageDays`, `#dailyMortality`, `#waterFreezeFraction`;
`src/farmbench/engine/livestock-ration.ts#thermalBandsForDay`,
`#mitigateThermalLoad`; `src/farmbench/engine/water-operations.ts`
`#stockWaterHeated`, `#waterSystemStatus`, `#checkStockWater`;
`lat.md/livestock-systems.md#Nutrition and growth`,
`lat.md/nutrient-herd-detail.md#Reserves and mortality`,
`lat.md/weather.md#Climate regimes`.
