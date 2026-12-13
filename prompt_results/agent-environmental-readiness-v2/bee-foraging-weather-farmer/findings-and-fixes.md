# Findings and fixes - bee foraging weather

Fresh source-only audit. Every finding is source-verified at file/symbol level
in the current tree. No runtime probe, dispatcher probe or live model provider
was run (RULES.md), so no finding claims a runtime outcome. Carried items were
re-checked against current source.

Summary: **0 High, 4 Medium, 3 Low**.

## F32-01 - The bloom calendar uses flat Jan-based 30-day months against a March-start calendar

- Severity: Medium
- Evidence class: source-verified
- Where: `src/farmbench/engine/bees.ts#apiaryBloomActive` (`688-697`); the same
  math duplicated in `src/farmbench/engine/observe-views.ts` (`3814-3826`);
  calendar authority `src/farmbench/core/calendar.ts#calendarDateFromRunDay`
  and `#runDayFromCalendarDate`
- Why: the conversion `(month - 1) * 30 + day` assumes a January-based flat
  year, but the run day starts on March 1 with real month lengths. Dandelion
  4/15-5/20 becomes run days 105-140 (mid-June to mid-July) instead of 46-81.
  The whole wildflower calendar is roughly two months late, so
  `apiaryBloomActive` gates the wildflower nectar factor (0.55 gap) and alerts
  on the wrong days.
- Exact fix: convert with `runDayFromCalendarDate(month, day)` (or convert the
  run day with `calendarDateFromRunDay` before comparing month/day), and reuse
  the helper in `observe-views.ts`.
- Regression, positive: on run day 46 (April 15) the dandelion window is
  active; on run day 100 it is not.
- Regression, negative: no window boundary changes outside the calendar, and
  the apiary honey path is otherwise unchanged.

## F32-02 - Two inconsistent weather-foraging models (honey vs pollination)

- Severity: Medium
- Evidence class: source-verified
- Where: `src/farmbench/engine/apiary-quality.ts#forageIndex` (`398-445`)
  versus `src/farmbench/engine/bees.ts#forageWeatherFactor` (`734-764`), the
  latter consumed by
  `src/farmbench/engine/agronomy-field-weather.ts#canonicalPollinationFactor`
  (`8-28`)
- Why: the same weather produces different flightability for honey and for
  pollination. `forageIndex` returns 0 above 5 mm rain, has a hard 12-35 C band
  with an 18-32 C plateau, a 0.2 wind floor and a frost penalty;
  `forageWeatherFactor` has no hard rain stop (10 mm still ~0.63), a linear
  mean-temperature ramp from 5 C, and a different wind curve. A day that yields
  no honey can still score near-full pollination.
- Exact fix: have `canonicalPollinationFactor` call `forageIndex` (or a shared
  `flightabilityForWeather` helper both delegate to), keeping one band/rain/wind
  authority.
- Regression, positive: for a 10 mm rain day at 22 C, honey gain and
  pollination use the same value.
- Regression, negative: on a clear 25 C day both return 1 and the pollination
  factor matches today's value.

## F32-03 - Harvest pollination reads non-regime, non-field weather

- Severity: Medium
- Evidence class: source-verified
- Where: `src/farmbench/engine/crop-completion-harvest.ts` (`1189`,
  `dailyWeather(seed ?? 'farmbench', completedClock.day)`) feeding
  `canonicalPollinationFactor` (`1195-1213`); contrast
  `src/farmbench/engine/bees.ts#createApiarySystem` (`1082-1087`,
  `weatherForRunDay`) and the agronomy field-weather path
- Why: harvest settles pollination with a weather read that ignores the active
  climate regime and field microclimate, while daily foraging and the flowering
  tick use the regime-aware resolver. Under drought/heat/wet regimes the same
  hive gets different forage weather at harvest than during the season, which
  can inflate or deflate the pollination factor that reaches yield settlement.
- Exact fix: use `weatherForRunDay` with `state.climate` and the year index, or
  the field's settled local weather, at the harvest call site.
- Regression, positive: in a drought-regime year the harvest pollination factor
  equals the factor from the same day's regime-aware weather.
- Regression, negative: neutral regime and no microclimate give the identical
  factor to today.

## F32-04 - Honey grade does not respond to foraging weather

- Severity: Medium
- Evidence class: source-verified
- Where: `src/farmbench/engine/apiary-quality.ts#honeyGrade` (`128-160`);
  `#honeyGradeFromHiveState` (`691-710`);
  `src/farmbench/engine/bees-winter-storage.ts` moisture/purity settlement;
  `src/farmbench/tools/livestock/registry-apiary-harvest.ts`
- Why: rain, wind and temperature change only honey *quantity* (through
  `forageWeather`). Grade is derived from persisted moisture/purity, storage
  temperature/humidity, crystallisation, residue and smoke taint; floral purity
  defaults from hive state rather than flight weather. The stage-6 question
  "does weather-depressed nectar reduce grade and settlement" is therefore only
  half true: quantity falls, grade does not follow foraging weather.
- Exact fix: either document explicitly that grade is storage- and
  health-driven and remove it from the weather lens, or make nectar stress feed
  floral purity/moisture (for example low nectar-flow days raise moisture via
  less ripening) so weather-aware harvest timing has a grade edge.
- Regression, positive (if wired): a run of non-flyable days before harvest
  lowers the lot grade and the sale multiplier drops.
- Regression, negative (if documented): grade multipliers are unchanged and the
  report no longer claims a weather-to-grade link.

## F32-05 - `pollinationForageWeather` is a dead helper

- Severity: Low
- Evidence class: source-verified
- Where: `src/farmbench/engine/agronomy.ts#pollinationForageWeather` (`424`)
  delegating to `#resolvePollinationForageWeather` (`381`); production search
  finds no caller (only tests import it)
- Why: a dead public surface suggests a weather-to-pollination path that is not
  wired; the live path is `canonicalPollinationFactor`.
- Exact fix: delete both helpers, or route `canonicalPollinationFactor` through
  `resolvePollinationForageWeather` so the published helper is the authority.
- Regression, positive: after deletion there is one pollination weather
  function and the exported API no longer advertises a dead one.
- Regression, negative: no call sites means no behavior change.

## F32-06 - The apiary tick hard-codes drought severities instead of the shared authority

- Severity: Low
- Evidence class: source-verified
- Where: `src/farmbench/engine/bees.ts#createApiarySystem` (`1125-1136`:
  0.8 for an active drought event, 0.6 for a drought regime, a dry-streak proxy
  otherwise)
- Why: `src/farmbench/engine/water-rights.ts#droughtSeverityForState` is the
  published authority used by water operations; the apiary re-derives its own
  three-tier severity, so the bees' desiccation dearth can disagree with the
  farm's drought state (and the dry-streak proxy can call drought with no
  drought event).
- Exact fix: call `droughtSeverityForState(state)` for the apiary's
  `droughtSeverity`.
- Regression, positive: during a declared drought the apiary uses the same
  severity as irrigation and the dearth matches the farm drought band.
- Regression, negative: no drought gives severity 0 and unchanged forage.

## F32-07 - Stale temperature-band comment (says 38 C, value is 35 C)

- Severity: Low
- Evidence class: source-verified
- Where: `src/farmbench/engine/apiary-quality.ts` (`37-42`, comment on
  `FORAGE_OPTIMAL_MAX_TEMP_C`)
- Why: the comment says `FORAGE_MAX_BLOOM_TEMP_C` is 38 C; it is 35
  (`apiary-quality.ts:36`). It could mislead calibration.
- Exact fix: correct the comment to 35 C.
- Regression, positive: the comment matches the constant.
- Regression, negative: no behavior change.

## Prior-run reconciliation

The earlier run's seven findings were re-checked: F32-01 to F32-07 all still
reproduce. The prompt's "resolved" note is accurate for the live
`canonicalPollinationFactor` path and the foraging counterfactual (a `lotLens`),
but the dead `pollinationForageWeather` and the absent weather-to-grade link
remain, as the caveat says.
