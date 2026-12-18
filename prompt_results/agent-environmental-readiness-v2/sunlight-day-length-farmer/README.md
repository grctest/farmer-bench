# Sunlight day-length farmer - environmental readiness audit (re-audit)

Lens: solar radiation and day length as pacemakers of the season - GDD,
photoperiod and vernalization deciding whether light and thermal time actually
pace crop development. Fixed seed, 365 days, public tools.

Evidence labels: **source-verified**, **committed-artifact**,
**runtime-probed**, **historical**. No runtime probe, test run or full-season
simulation was executed for this re-audit; every claim below comes from reading
`lat.md`, `README.md`, catalog data and `src/` (static audit).

## Documents

| Stage | Document |
|---|---|
| 1 | [01-orientation.md](01-orientation.md) |
| 2 | [02-planting-thermal-time.md](02-planting-thermal-time.md) |
| 3 | [03-gdd-accumulation.md](03-gdd-accumulation.md) |
| 4 | [04-vernalization.md](04-vernalization.md) |
| 5 | [05-photoperiod.md](05-photoperiod.md) |
| 6 | [06-development-pacing.md](06-development-pacing.md) |
| 7 | [07-profit.md](07-profit.md) |
| - | [findings-and-fixes.md](findings-and-fixes.md) |

## Verdict

GDD is real thermal time (Tmin/Tmax with base and upper cutoff), vernalization
and photoperiod gate the long-day crop in the live tick, and stage transitions
drive quality, pest and harvest timing. Remediation genuinely fixed the
duplicate chilling constant and the latitude basis, and now discloses winter
wheat's harvest horizon at planting, in field status and in the crop guide.

The core caveat is unchanged: the only light-sensitive crop cannot mature
in-year on seed 1, and no light-driven counterfactual lens exists, so the light
edge has no priced payoff in the 365-day horizon (Critical). A new High finding
is that the day-length formula is Jan-based but is fed crop-year run days at
every production call site, putting the photoperiod gate ~two months out of
phase and making two published day-length values disagree. Solar still paces
only the long-day class on the live path, the zoned-stand light path diverges
from the whole-field one, the light readouts are crop-agnostic, projections are
still flat-rate, and the solar envelope is seasonally phase-shifted.

Totals: 1 Critical, 1 High, 5 Medium, 7 Low open. Against the previous audit:
2 findings resolved, 1 partially resolved, 2 still present, 11 new.

## Key sources

`src/farmbench/engine/phenology.ts#gddForDay`, `#stageForGdd`,
`#stageForStandGdd`, `#photoperiodFactor`, `#vernalizationProgress`,
`#effectiveGddForDay`, `#solarGddModifier`,
`#VERNALIZATION_REQUIRED_CHILLING_HOURS`;
`src/farmbench/engine/chill-photoperiod.ts#dayLengthHours`;
`src/farmbench/engine/agronomy.ts#dayLengthHours`, `#quarterlyCropGdd`,
`#photoperiodResponseClassForStand`,
`#SOLAR_GDD_SENSITIVITY_BY_RESPONSE_CLASS`, `#createAgronomySystem`;
`src/farmbench/engine/crop-zones.ts#advanceZoneTick`;
`src/farmbench/engine/calibrated-weather.ts#AMES_ANCHOR`;
`src/farmbench/engine/weather.ts#DailyWeather`, `#clearSkySolarMj`;
`src/farmbench/core/calendar.ts#daylightHoursForRunDay`,
`#janDayOfYearFromRunDay`;
`src/farmbench/engine/observe-views.ts#projectFieldBlocks`;
`src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES`;
`lat.md/crops.md#Crop development`.
