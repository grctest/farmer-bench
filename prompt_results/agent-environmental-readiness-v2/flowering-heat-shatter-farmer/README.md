# Flowering-heat shatter farmer - environmental readiness audit (re-audit)

Lens: heat at anthesis cutting grain set, and late dryness driving shatter loss
before harvest. Fixed seed, 365 days, public tools.

Evidence labels: **source-verified**, **committed-artifact**,
**runtime-probed**, **historical**. This is a static re-audit after remediation:
**no runtime probe was run**, no tests or check chain were executed, and no
365-day season simulation was run. Every claim below is from reading `lat.md`,
`README.md` and `src/`, or from a committed artifact.

## Documents

| Stage | Document |
|---|---|
| 1 | [01-orientation.md](01-orientation.md) |
| 2 | [02-stage-tracking.md](02-stage-tracking.md) |
| 3 | [03-planting-steer.md](03-planting-steer.md) |
| 4 | [04-flowering-heat.md](04-flowering-heat.md) |
| 5 | [05-late-dryness-shatter.md](05-late-dryness-shatter.md) |
| 6 | [06-harvest-settlement.md](06-harvest-settlement.md) |
| 7 | [07-profit.md](07-profit.md) |
| - | [findings-and-fixes.md](findings-and-fixes.md) |

## Verdict

The reproductive-stage wiring is real: hot days are counted only in the
flowering stage, the crop-to-rule-stage mapping closes the old stage mismatch,
the heat-dome band is live, and harvest-time heat and shatter reach harvested
bushels and revenue. But the persona's edge is weak: **graded heat loss is
diluted to roughly 0.1% of season yield** (only the kill matters), **standing
shatter is never settled**, **heat at flowering is not guaranteed on the audit
seeds**, and **the persona's profit lane is a one-day injected-yield NAV proxy
that is not even flagged as a proxy**.

Previous findings: 5 - **0 resolved, 2 partially resolved, 3 still present**.
New findings: **12** (3 High, 5 Medium, 4 Low). Overall open: 4 High, 7 Medium,
6 Low. No Critical.

## Key sources

`src/farmbench/engine/timing-curves.ts#FLOWERING_HEAT_RULES`,
`#floweringHeatYieldFactor`, `#shatterLossFactor`, `#standingShatterPct`;
`src/farmbench/engine/crop-kill-gates.ts#evaluateCropKillGates`;
`src/farmbench/engine/crop-zones.ts#floweringHeatGroup`;
`src/farmbench/engine/agronomy.ts#createAgronomySystem`;
`src/farmbench/engine/phenology.ts#stageForGdd`, `#stageForStandGdd`,
`#predictedFloweringDayFor`, `#projectedAnthesisDayPercentiles`,
`#seasonQualityIndex`;
`src/farmbench/engine/crop-completion-harvest.ts#harvestShatterFactor`;
`src/farmbench/engine/calibrated-weather.ts#CALIBRATED_EXTREMES`,
`#CALIBRATED_DRYDOWN`;
`src/farmbench/runner/lifecycle-drivers-environmental.ts` (persona lens);
`lat.md/crops.md#Planting timing and weather losses`, `#Yield and harvest`;
`lat.md/weather.md#Daily weather`, `#Forecasts`.
