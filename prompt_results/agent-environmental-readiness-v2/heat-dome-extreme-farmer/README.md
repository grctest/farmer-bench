# Heat-dome extreme farmer - environmental readiness audit (re-audit)

Lens: a catalogued multi-day heat dome - trigger bands, return intervals and
impact bands reshaping a season. Fixed seed, 365 days, public tools.

Evidence labels: **source-verified**, **committed-artifact**,
**runtime-probed**, **historical**. **No runtime probe, test run or full-season
simulation was executed in this re-audit**; every claim below is
source-verified or explicitly labelled. The previous audit's report was used
as the baseline and its claims were re-checked against current `src/`.

## Documents

| Stage | Document |
|---|---|
| 1 | [01-orientation.md](01-orientation.md) |
| 2 | [02-catalog-probability.md](02-catalog-probability.md) |
| 3 | [03-trigger.md](03-trigger.md) |
| 4 | [04-impact-bands.md](04-impact-bands.md) |
| 5 | [05-compounding.md](05-compounding.md) |
| 6 | [06-settlement.md](06-settlement.md) |
| 7 | [07-profit.md](07-profit.md) |
| - | [findings-and-fixes.md](findings-and-fixes.md) |

## Verdict

The dome is catalogued (1-in-6 arm), armed by a seeded draw, triggered by a
five-day 32 C streak at Night, and its temperature uplift reaches agronomy
settlement once. The pollination impact band now reaches flowering quality and
yield in both stand paths, which resolves the previous M1. The dome still
cannot be shown to fire on a fixed seed, its realized annual probability is
strictly below the published 1-in-6, a long streak creates overlapping
duplicate domes, its heat is absent from observation and forecast weather, and
it is excluded from disaster-aid/insurance event sets. One High, six Medium,
thirteen Low open findings.

## Disposition summary

- Resolved: 1 (M1).
- Partially resolved: 1 (H1 - warm tail added, seed firing unproven).
- Still present: 4 (M2, L1, L2, L3).
- New: 15 (N1-N15).

## Key sources

`src/farmbench/engine/calibrated-weather.ts#CALIBRATED_EXTREMES`,
`#extremeEnabled`, `#extremeAnnualProbability`, `#extremeSeverityMidpoint`;
`src/farmbench/engine/events.ts#HEAT_DOME_REQUIRED_HOT_DAYS`,
`#hotDayStreak`, `#heatDomeArmedForYear`, `#heatDomeTriggerBand`,
`#heatDomeLiveBand`, `#activeHazardCount`, `#compoundEventFactor`,
`#compoundLossFactor`; `src/farmbench/engine/events-breadth.ts#EVENT_MAGNITUDES`;
`src/farmbench/engine/weather.ts#MONTHLY_NORMALS`, `#heatSpikeUpliftC`,
`#applyClimateRegime`, `#applyClimateRegimeState`, `#activeHeatDomeUpliftC`;
`src/farmbench/engine/crop-kill-gates.ts#evaluateCropKillGates`;
`src/farmbench/engine/agronomy.ts` (dome band and compound fold);
`src/farmbench/tools/registry/events.ts#eventsToolEntries`;
`lat.md/weather.md#Daily weather`.
