# Stage 4 - Weather and foraging

## Verdict

**Partially functional.** Weather, drought, smoke, bloom and water all reach nectar intake and pollination. One High defect: the calibrated wildflower calendar is evaluated on a January-based month scale while every caller passes crop-year run days (day 1 = March 1), shifting all bloom windows by about two months.

## Evidence matrix

| Gate | Evidence | Exact symbol | Class |
|---|---|---|---|
| Exposed | `manage_bees action=forage` returns a forage report from weather or explicit weather args; observation publishes `forageIndex`, `nectarWindow` and `bloomCalendar` | `manageBeesForage`, `src/farmbench/engine/observe-views.ts` | source-verified |
| Reachable | Weather is read from the run day/climate; explicit `tMaxC/tMinC/windMs/precipMm` override it for reporting only | `manageBeesForage` | source-verified |
| Executed | The apiary tick reads `weatherForRunDay`, computes drought severity (event 0.8, climate regime 0.6, dry streak up to 0.7), smoke index and `forageIndex`, then applies it to nectar | `src/farmbench/engine/bees.ts#createApiarySystem` | source-verified |
| Effective - nectar | `nectarFlow = (0.08 * placementFactor * bloomMultiplier * (1 - sitingHazard) / 4) * waterFactor`, then `updateColony` multiplies by `population/10000`, `health/100` and `forageWeather * (1 - sitingHazard)` | `src/farmbench/engine/bees.ts#updateColony` | source-verified |
| Effective - weather | `forageIndex` scores bloom temperature (12-35 C, optimal 18-32), wind, rain (0 above 5 mm when blooming), frost, smoke (curtailment from index 35) and drought desiccation | `src/farmbench/engine/apiary-quality.ts#forageIndex` | source-verified |
| Effective - pollination | `canonicalPollinationFactor` feeds both the flowering tick and harvest; it uses `forageWeatherFactor` (temperature/rain/wind) and `pollinationFactor` | `src/farmbench/engine/agronomy-field-weather.ts#canonicalPollinationFactor` | source-verified |
| Effective - bloom multiplier | Seam-linked colonies multiply field bloom (`1.25` in bloom, `1` between blooms, `0.7` bare, `0.3` after a cut) by 1 only when `apiaryBloomActive(day)`, else by `WILDFLOWER_GAP_FACTOR` (0.55) | `bloomBonusForField`, `apiaryBloomActive`, `createApiarySystem` | source-verified |
| **Day-basis defect** | `apiaryBloomActive` maps a window to `(month-1)*30 + day` and compares it to the run day. The calendar starts March 1 (`CROP_YEAR_MONTHS = [3,4,...]`), so dandelion 4/15-5/20 becomes run days 105-140 = **June 13-July 18**; goldenrod 8/25-10/15 becomes 235-285 = **Oct 5-Nov 24**. During the real April-May bloom the factor is 0.55; in late autumn it is 1. | `src/farmbench/engine/bees.ts#apiaryBloomActive`, `src/farmbench/core/calendar.ts#CROP_YEAR_MONTHS` | source-verified (HB-01) |
| Observable | Alerts publish "outside calibrated bloom windows" and observation publishes the bloom calendar with the same shifted windows | `apiaryAlerts`, `observe-views` | source-verified |
| Durable | Weather effects land in persisted `honeyKg`, `forageDearthTicks`, `smokeTaintPct` and winter deficit | `createApiarySystem` | source-verified |

## Trace

Weather is not cosmetic: it gates nectar through `forageIndex`, gates the water draw (`consumeColonyWater`), raises smoke taint and storage loss, and feeds the same forage number used by pollination at harvest. Rain above 5 mm with bloom present grounds foragers (index 0); a drought above severity 0.6 starts the dearth counter.

HB-01 is an arithmetic impossibility, not a judgement call. The clock's day 1 is March 1 (`calendarDateFromRunDay` walks `CROP_YEAR_MONTHS` starting at March), while `apiaryBloomActive` treats day 1 as January 1. The correct fix is to convert each window through `runDayFromCalendarDate(month, day)` (or convert the run day with `janDayOfYearFromRunDay`), exactly as agronomy does for extension-service tables.

## Findings

- **HB-01 (High)** - wildflower bloom windows are compared against crop-year run days on a January-based scale.
