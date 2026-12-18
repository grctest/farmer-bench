# Livestock heat-load farmer - environmental readiness audit (re-audit)

Lens: rising tMax and heat load cutting intake, gains, milk, eggs and
fertility, and how shade, cooling and shelter mitigate it. Fixed seed, 365
days, public tool surface.

Evidence labels: **source-verified**, **committed-artifact**,
**runtime-probed**, **historical**. This re-audit is static: no test, check
chain, season run or live provider was executed (operator compute limit). All
claims are read from current `src/` and `lat.md`, not observed at runtime.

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

Heat load is live and consequential: thermal bands drive health, condition and
mortality; heat-adjusted gain and yield reach egg and milk output; shelter
really cuts thermal load; heat reaches conception on AI, natural and timed-AI
Night paths; gestation loss now shares the conception fertility curve; and
dairy tank heat is a real loss chain with paid cooling actions.

It is not fully agent-ready. Two High findings: the heat-dome event's 5-9 C
tMax uplift is applied to crops but never to livestock settlement or herd
readouts, and unmanaged layer flocks are charged the heat-intake penalty twice
on yield (the previous audit's unproven M1, now proven statically). The
remaining Medium/Low findings are observation gaps (no applied intake factor,
thermal load or relief; heat windows only for broiler/feedlot), inconsistent
heat inputs across reproduction paths, water demand that ignores heat, static
animal cooling, provisional constants, and dead/duplicated heat code.

Previous findings: 2 resolved (H1 two heat-fertility authorities, L2
barrel-only factor), 3 partially resolved (M2 shelter relief, M3 numeric
readout, L1 unpublished thresholds), 1 still present and re-rated High (M1
double layer charge). Current open set: **2 High, 8 Medium, 6 Low**.

## Key sources

`src/farmbench/engine/livestock-ration.ts#HEAT_BANDS`,
`#heatIntakeFactor`, `#heatFertilityFactor`, `#heatFactorForHerd`,
`#thermalBandsForDay`, `#mitigateThermalLoad`, `#shelterThermalRelief`;
`src/farmbench/engine/livestock-tick.ts` (lines 228-281, 867-963,
1643-1648); `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline`;
`src/farmbench/engine/livestock-breeding.ts#gestationLossProbability`,
`#thiConceptionPenalty`; `src/farmbench/engine/advanced-reproduction.ts`
(275-285, 403-411); `src/farmbench/engine/weather.ts#activeHeatDomeUpliftC`
(2098-2121); `lat.md/livestock-systems.md#Nutrition and growth`,
`lat.md/nutrient-herd-detail.md#Body condition and hazards`,
`lat.md/weather.md#Climate regimes`.
