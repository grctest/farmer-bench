# Heat-dome extreme farmer - environmental readiness audit

Lens: a catalogued multi-day heat dome - trigger bands, return intervals and
impact bands reshaping a season. Fixed seed, 365 days, public tools.

Evidence labels: **source-verified**, **committed-artifact**,
**runtime-probed**, **historical**. No full-season run or provider was executed.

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
five-day 32 C streak at Night, and its temperature uplift reaches daily weather
and crop heat stress. The polling-loss impact band is telemetry only, the dome
does not fire on the audit seeds, and `lat.md/weather.md` publishes the wrong
hot-day requirement. One High, two Medium, two Low.

## Key sources

`src/farmbench/engine/calibrated-weather.ts#CALIBRATED_EXTREMES`,
`#extremeEnabled`, `#extremeAnnualProbability`; `src/farmbench/engine/events.ts#HEAT_DOME_TRIGGER_TEMP_C`,
`#HEAT_DOME_REQUIRED_HOT_DAYS`, `#hotDayStreak`, `#heatDomeArmedForYear`,
`#heatDomeTriggerBand`, `#compoundEventFactor`, `#compoundLossFactor`;
`src/farmbench/engine/events-breadth.ts#EVENT_MAGNITUDES`;
`src/farmbench/engine/weather.ts` (event `tMaxUpliftC`);
`lat.md/weather.md#Daily weather`.
