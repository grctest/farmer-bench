# Drought-heat-at-bloom farmer - environmental readiness audit (re-audit)

Lens: dry/hot regimes desiccate nectar and extreme heat at anthesis blasts
pollination. Fixed seed, 365 days, public tools - audited statically.

Evidence labels: **source-verified**, **committed-artifact**,
**runtime-probed**, **historical**. **No runtime probe, test, check chain or
365-day season run was executed in this re-audit**; every conclusion is read
from current `src/`, `lat.md` and committed artifacts.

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

Drought is live and consequential end to end: a dry regime really cuts wet
days and nectar, drought desiccation is bounded and consumed by the colony
tick and contract settlement, and depressed stores reduce harvested honey and
cash. Heat is live for crops only. Anthesis heat reaches the crop stand's
graded loss and kill gates, but no heat term reaches bee pollination, honey
gain or colony health, and the heat dome's temperature uplift is not even
visible to apiary weather reads. Drought severity is also computed three
ways - the apiary's local ladder, the event-only shared authority, and the
regime - and the number published to the agent can contradict the number
charged to the colony.

Counts: **0 Critical, 1 High, 8 Medium, 8 Low.** Baseline dispositions: 0
resolved, 2 partially resolved (F34-04, F34-05), 3 still open (F34-01,
F34-02, F34-03); 11 new findings. The prompt's five-day-streak remediation
claim is verified, but F34-01 (anthesis heat to bees) is not resolved.

## Key sources

`src/farmbench/engine/bees.ts#createApiarySystem`, `#updateColony`,
`#pollinationFactor`, `#forageWeatherFactor`;
`src/farmbench/engine/apiary-quality.ts#forageIndex`,
`#droughtDesiccationFactor`, `#honeyGradeFromHiveState`,
`#apiaryObservationProjection`;
`src/farmbench/engine/agronomy-field-weather.ts#canonicalPollinationFactor`;
`src/farmbench/engine/timing-curves.ts#FLOWERING_HEAT_RULES`,
`#floweringHeatYieldFactor`;
`src/farmbench/engine/crop-kill-gates.ts#evaluateCropKillGates`;
`src/farmbench/engine/water-rights.ts#droughtSeverityForState`;
`src/farmbench/engine/weather.ts#applyClimateRegime`,
`#applyClimateRegimeState`, `#resolveWeatherForDay`;
`src/farmbench/engine/calibrated-weather.ts#CALIBRATED_EXTREMES`,
`#WET_REGIME_PROBABILITY_MULTIPLIER`;
`src/farmbench/engine/events.ts#HEAT_DOME_REQUIRED_HOT_DAYS`,
`#hotDayStreak`, `#heatDomeArmedForYear`;
`src/farmbench/tools/registry/foundation.ts#apiaryQuality`;
`src/farmbench/engine/observe-views.ts#projectApiaryBlocks`;
`lat.md/weather.md#Climate regimes`, `lat.md/events-markets.md#Events`,
`lat.md/crops.md#Planting timing and weather losses`,
`lat.md/livestock.md#Apiary`.
