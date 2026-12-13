# Sunlight and day-length farmer - environmental readiness audit (v2)

Source-only audit of the light-and-thermal-time tech tree: daily solar radiation and
day length -> GDD against crop base temperatures -> vernalization and photoperiod gates
-> stage transitions -> harvest timing and profit. Runtime behavior was **not re-probed**.

**Verdict: PARTIALLY READY.** Light and thermal time observably pace development, and
the vernalization/photoperiod gates are live for the one long-day crop. But the only
light-sensitive crop (winter wheat) cannot mature inside the 365-day scored year, and
solar scaling reaches only long-day stands, so the light edge cannot turn into in-year
profit (L-1, L-2).

## Scope

- Lens: solar radiation and day length as pacemakers; not fertility, irrigation
  hardware, pest control or marketing except where the calendar directly changes them.
- Fixed-seed 365-day operation is the intended use; this audit did not run it.

## Documents

| Stage | Document | Question |
|---|---|---|
| 1 | [01-orientation.md](01-orientation.md) | Are latitude, day length, solar radiation, GDD and base temps visible? |
| 2 | [02-planting-thermal-time.md](02-planting-thermal-time.md) | Do planting orders open stands that accrue GDD from the sowing date? |
| 3 | [03-gdd-accumulation.md](03-gdd-accumulation.md) | Is daily GDD real thermal time with base and cutoff? |
| 4 | [04-vernalization.md](04-vernalization.md) | Do winter crops accumulate chill and gate stem extension? |
| 5 | [05-photoperiod.md](05-photoperiod.md) | Does day length accelerate or delay flowering? |
| 6 | [06-development-pacing.md](06-development-pacing.md) | Do stages change quality, pest and harvest timing? |
| 7 | [07-profit.md](07-profit.md) | Does a fixed-seed year reward synchronising stages with light? |
| - | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings with exact fixes |
| - | [verification.md](verification.md) | Evidence basis, what was not run, limits |

## Design context read

`README.md`; `lat.md/crops.md` (Crop development); `lat.md/weather.md` (Daily weather,
Climate regimes); `lat.md/season-workflows.md`; `lat.md/tool-domains.md`;
`lat.md/tool-catalog.md`.

## Primary source anchors

- `src/farmbench/engine/phenology.ts#gddForDay`, `#stageForGdd`,
  `#stageForStandGdd`, `#vernalizationProgress`, `#photoperiodFactor`,
  `#solarGddModifier`, `#effectiveGddForDay`, `#dailyQualityProduct`,
  `#VERNALIZATION_REQUIRED_CHILLING_HOURS`
- `src/farmbench/engine/chill-photoperiod.ts#dayLengthHours`,
  `#CHILLING_SOIL_TEMP_C`, `#WARM_NIGHT_CHILL_SHARE`,
  `#WINTER_WHEAT_CRITICAL_DAY_HOURS`, `#WINTER_WHEAT_PHOTOPERIOD_SENSITIVITY`
- `src/farmbench/engine/agronomy.ts#quarterlyCropGdd`, `#cropSolarForDay`,
  `#photoperiodResponseClassForStand`, `#chillingHoursSincePlanting`,
  `#DAYLIGHT_LATITUDE_DEG`, `#createAgronomySystem`
- `src/farmbench/engine/calibrated-weather.ts#AMES_ANCHOR`
- `src/farmbench/engine/weather.ts#DailyWeather`, `#dailyWeather`
- `src/farmbench/engine/observe-views.ts` (field blocks: day length, base temp,
  vernalization fraction, photoperiod factor, GDD fraction)
- `src/farmbench/engine/crop-zones.ts` (zoned stand GDD path)
- `src/farmbench/tools/registry/advanced-systems.ts#get_climate`

## Finding summary

| Id | Severity | One-line |
|---|---|---|
| L-1 | Critical | Winter wheat cannot mature within the 365-day scored year, so light gating never pays off. |
| L-2 | High | Solar GDD scaling is passed only for long-day stands; day-neutral sensitivity is unreachable. |
| L-3 | Medium | Field observation publishes winter-wheat vernalization/photoperiod numbers for every crop. |
| L-4 | Medium | `get_climate` exposes no day length, solar, GDD or base temperature. |
| L-5 | Low-Medium | `photoperiodFactor` ceiling behaviour differs by call site. |
| L-6 | Low | Two constant names for the same chilling requirement. |

Details and exact fixes: [findings-and-fixes.md](findings-and-fixes.md).
