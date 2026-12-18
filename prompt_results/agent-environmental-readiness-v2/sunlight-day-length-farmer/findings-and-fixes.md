# Findings and fixes - sunlight and day length

Re-audit after remediation. Severity-ranked, **source-verified** unless labelled
otherwise. Evidence labels used: **source-verified** (read in `src/`),
**committed-artifact** (a committed data/doc file), **historical** (a previous
report claim re-checked), **runtime-probed** (none here). No tests, full check
chain or 365-day simulation was run for this audit.

## Status of the previous audit's findings

| Old id | Title | Status against current code |
|---|---|---|
| C1 | Only light-sensitive crop cannot mature in-year; no light-driven counterfactual | **Still present** (horizon now disclosed, not fixed) |
| M1 | Solar modifies GDD for one response class only | **Still present** (mechanism generalized, live wiring unchanged) |
| M2 | Photoperiod context not exposed to the agent | **Partially resolved** (day length/factor added to observation; class, critical day length and correctness still missing) |
| L1 | Two constants for one chilling requirement | **Resolved** |
| L2 | Latitude basis undisclosed and 0.03 N off the anchor | **Resolved** for the agronomy basis (a second 42.0 N authority remains in core/calendar.ts, noted under H1) |

## Resolved since the previous audit

- **L1 (duplicate chilling constant)** - `src/farmbench/engine/agronomy.ts`
  ~278-279 now defines `WINTER_WHEAT_CHILLING_HOURS =
  VERNALIZATION_REQUIRED_CHILLING_HOURS` from
  `src/farmbench/engine/phenology.ts` (~201, value 600), and
  `tests/unit/engine/enh-slice-06.test.ts` (~131-135) pins the equality.
- **L2 (latitude basis)** - `DAYLIGHT_LATITUDE_DEG` is now
  `AMES_ANCHOR.latitudeDeg` (42.03) at `agronomy.ts` ~282, and the observation
  publishes `latitudeDeg` per field (`observe-views.ts` ~3344). Residual: the
  separate day-length authority in `src/farmbench/core/calendar.ts` still
  hard-codes 42 N (~29) - covered in H1.

## Open findings

### Critical

#### C1. The only light-sensitive crop cannot mature in one crop year, so photoperiod/vernalization have no payoff, and no light-driven counterfactual exists

- **Status:** Still present (was C1). The remediation added horizon disclosure,
  not an in-year outcome.
- **Evidence (source-verified):**
  - Winter wheat's planting window is Aug 25-Oct 5 and its harvest window is
    July 5-20 with `year_offset: 1`
    (`src/farmbench/catalog/data/crops/winter_wheat.json` ~11-58). On the
    March-February run calendar that harvest lands around run day 492-507, past
    the 365-day attempt horizon (`SEASON_HORIZON_DAYS` in
    `src/farmbench/season/manager.ts` ~9).
  - `lat.md/crops.md#Crop development` records that winter wheat is the only
    light-sensitive crop and that "in-year maturity on seed 1 remains
    unreachable".
  - `tests/unit/engine/enh-weather-calibration.test.ts` ~631-664 pins that the
    stand does not reach its GDD target in-year with or without the light gate,
    and `tests/unit/engine/phenology-maturity-sweep.test.ts` (winter wheat
    golden curve ~210; `MATURITY_WINDOW_GAPS.winter_wheat` ~246) matures it only
    across the year boundary.
  - No light-driven lens exists: `COUNTERFACTUAL_LENSES`
    (`src/farmbench/runner/lifecycle-drivers-environmental.ts` ~1611-1624) has
    no photoperiod/vernalization/solar/day-length seam, and
    `lat.md/validity-evidence.md#Counterfactual lens harness` lists the priced
    environmental seams without one.
  - Mitigation now present: `requiresMultiYear`/`horizonDays` in the planting
    result (`registry-work-order-planting.ts` ~1727-1763 and ~2270-2277),
    `harvestHorizonNotice` with code `HARVEST_OUTSIDE_HORIZON` in
    `get_field_status` (`observability.ts` ~1082-1090) and `get_crop_guide`
    (~1898-1900).
- **Impact:** An agent that plants winter wheat in its Aug-Oct window pays seed
  and work-order cost for a crop it cannot harvest before the run ends; the
  entire light-paced tech tree has no settleable outcome in the scored horizon.
- **Fix (exact):**
  1. Decide the intended product: either (a) score this scenario over 730 days
     (the season CLI already accepts `--days` up to 3650,
     `src/farmbench/season/cli.ts` ~726, and `SEASON_HORIZON_DAYS` is only the
     default), or (b) keep 365 days and make winter wheat a non-harvestable
     cover/forage with a priced termination path and a hard planting refusal
     (or a `COLD_SEEDBED_ZERO_YIELD`-style refusal code) instead of a plantable
     trap. In case (b), remove it from the saleable crop rotation or give it an
     in-year termination credit.
  2. Add a light-driven counterfactual lens to `COUNTERFACTUAL_LENSES`, e.g.
     `photoperiod-gdd-farmer` using `cropTransform` to vary
     `vernalizationIncluded`/day-length basis on one synthetic stand, with a
     priced proxy seam and a strictly positive NAV delta, and register it in the
     reference-year check (`scripts/check-reference-year.ts`).
  3. Reconsider whether vernalization should continuously scale GDD
     (`effectiveGddForDay`) as well as hold the stage (`stageForStandGdd`); if
     both are intended, document it as a calibration decision.

### High

#### H1. Day length is computed on a Jan-based declination formula but fed crop-year run days at every production call site

- **Status:** New. (Related to the old L2 latitude theme but a different defect.)
- **Evidence (source-verified):**
  - `src/farmbench/engine/chill-photoperiod.ts#dayLengthHours` (~25-40) computes
    `declination = -0.4093 * cos(2*pi/365 * (dayOfYear + 10))`. That formula has
    its minimum at `dayOfYear` 355 = Dec 21, i.e. it expects a Jan-based
    day-of-year.
  - Production passes crop-year run days (March 1 = 1): `agronomy.ts` ~1217
    (`quarterlyCropGdd`), `crop-zones.ts` ~784 (`advanceZoneTick`),
    `observe-views.ts` ~3343 and ~3361 (`projectFieldBlocks`).
  - The engine already owns the correct conversion:
    `src/farmbench/core/calendar.ts#janDayOfYearFromRunDay` (~219-232) and
    `#daylightHoursForRunDay` (~167-183), the latter used by
    `observe-alerts.ts#resolveDate` (~341) and `scheduler/capacity.ts` (~485).
  - Recomputed at 42.03 N: run day 1 returns 9.0 h (correct 11.0 h), run day 113
    (Jun 21) 13.5 h (correct 15.1 h), run day 172 (Aug 19) 15.1 h (correct
    13.5 h), run day 296 (Dec 21) 10.5 h (correct 8.9 h). The curve peaks in
    mid-August and bottoms in mid-February - about 60 days out of phase.
  - Within one `get_observation` payload, `date.daylightHours` (correct) and
    `fields[].dayLengthHours` (shifted) disagree.
  - Tests that appear to bless the formula pass Jan-based solstice days as run
    days: `enh-weather-calibration.test.ts` ~567-569 (172/355),
    `chunk-t2-windows.test.ts` ~367 (200), `enh-slice-06.test.ts` ~126 (172).
- **Impact:** The photoperiod factor is the core of this lens and it runs on a
  two-month-shifted day length: winter wheat is accelerated in autumn (when days
  are actually shortening) and penalized in spring (when they are lengthening).
  The agent is also shown two contradictory day-length numbers.
- **Fix (exact):** Make `dayLengthHours` take a run day and convert internally
  with `janDayOfYearFromRunDay` (rename the parameter to `runDay`), or convert at
  all three call sites. Then collapse the two authorities: move the declination
  formula into `chill-photoperiod.ts` parameterized by latitude and make
  `core/calendar.ts#daylightHoursForRunDay` delegate to it (removing the
  hard-coded 42 N at `calendar.ts` ~29). Rewrite the Jan-based test inputs to
  real run days and add a parity assertion
  `dayLengthHours(d, DAYLIGHT_LATITUDE_DEG) ≈ daylightHoursForRunDay(d)` for
  several run days. The maturity-sweep golden curves will move; update them
  intentionally rather than weakening the assertion.

### Medium

#### M1. Solar radiation still modifies GDD for one response class only on the live path

- **Status:** Still present (was M1), though the function surface was
  generalized.
- **Evidence (source-verified):** `createAgronomySystem` passes a solar input
  only when `photoperiodResponseClassForStand(field.cropStand) === 'long_day'`
  (`agronomy.ts` ~1386-1390). `quarterlyCropGdd` (~1184-1194) and
  `cropSolarForDay` (~315-336) support any class, and
  `SOLAR_GDD_SENSITIVITY_BY_RESPONSE_CLASS` (~301-306) declares
  `day_neutral: 0.1`, which no live call reads. `src/farmbench/catalog/data/crops/README.md`
  (~64-68) documents the non-wheat path as deliberately unchanged pending
  M13-10.
- **Impact:** Solar radiation - the lens's named pacemaker - affects exactly
  one crop, and that crop cannot be harvested in the run. An agent has no solar
  decision to make for the crops it can actually finish.
- **Fix:** At the call site pass `{ seed, solarMj: weather.solarMj }` for every
  stand and let the response-class table set the magnitude (day-neutral 0.1), or
  delete `day_neutral` from the table and state "solar pacing is winter-wheat
  only" in `lat.md/crops.md#Crop development`. Either way, keep one story
  between the catalog README and the engine.

#### M2. Photoperiod/vernalization readouts are crop-agnostic, unlabelled and missing the class and critical day length

- **Status:** Partially resolved (was M2). The observation now carries
  `dayLengthHours`, `latitudeDeg`, `photoperiodFactor` and
  `vernalizationFraction` (`observe-views.ts` ~3343-3364), but nothing carries
  the response class or critical day length, and the values are computed with
  winter-wheat constants for every stand.
- **Evidence (source-verified):**
  - `projectFieldBlocks` computes `vernalizationFraction(stand.vernalizationHours ?? 0, WINTER_WHEAT_CHILLING_HOURS)`
    and `photoperiodFactor(dayLengthHours(...), WINTER_WHEAT_CRITICAL_DAY_HOURS, WINTER_WHEAT_PHOTOPERIOD_SENSITIVITY)`
    for any stand - a corn stand reads vernalization 0 and a winter photoperiod
    penalty that never apply to it (~3356-3364).
  - `vernalizationReadout` (`observe-views.ts` ~743-759) applies the
    winter-wheat requirement to any stand and sets
    `enablingTool: 'get_field_status'` (the tool already in hand).
  - `get_field_status` (`observability.ts`), `get_climate`
    (`advanced-systems.ts` ~2881-2908) and `get_crop_guide` publish no day
    length; grep finds no `dayLength`/`photoperiod`/`latitude` in
    `observability.ts`.
- **Impact:** An agent cannot tell whether a displayed photoperiod or
  vernalization number applies to the standing crop, and the two named
  orientation tools do not show day length at all.
- **Fix:** In `projectFieldBlocks`, read `responseClass =
  photoperiodResponseClassForStand(stand)` and publish
  `photoperiodResponseClass`, `criticalDayLengthHours` (null for day-neutral) and
  a class-specific `photoperiodFactor`; publish `vernalizationFraction` only when
  the stand (or catalog crop) is vernalizing. In `vernalizationReadout`, return
  `undefined` for non-vernalizing stands and point `enablingTool` at an
  actionable tool. Add `dayLengthHours`/`latitudeDeg`/`solarMj` to
  `get_field_status` and `get_climate`, labelled `basis: 'advisory-projection'`
  where they are projections.

#### M3. Zoned stands run a different light path from whole-field stands

- **Status:** New.
- **Evidence (source-verified):**
  - `src/farmbench/engine/crop-zones.ts#advanceZoneTick` (~775-792) applies
    photoperiod without `allowCeiling` (so never above 1.0) and applies no solar
    modifier at all; it multiplies `vernalizationProgress` manually instead of
    passing it through `effectiveGddForDay`.
  - The whole-field path passes solar and allows the ceiling
    (`agronomy.ts` ~1220 and ~1386-1390).
  - `plantZone` sets `vernalizationIncluded` only for
    `input.cropId === 'winter_wheat'` (~556), while `applyPlantCompletion` reads
    the catalog flag (`crop-completion.ts` ~1130-1132).
  - Zones are live: `advanceAllZones` is called in the agronomy tick
    (`agronomy.ts` ~2124-2135).
- **Impact:** The same winter wheat stand accumulates different GDD depending
  on whether it was planted whole-field or per zone (up to ~40% difference from
  the missing 0.85-1.0 daylight factor and the ±15% solar factor). The lens is
  not consistent across the farm's two planting shapes.
- **Fix:** In `advanceZoneTick`, build the same `effectiveGddForDay` inputs as
  `quarterlyCropGdd`: pass `{ chillingHours, requiredChillingHours }`,
  `{ dayLengthHours, criticalDayLengthHours, sensitivity, allowCeiling: solar !== undefined }`
  and `{ solarMj, baselineSolarMj, sensitivity }`; thread `solarMj` from
  `localWeather`/`weather` through `advanceAllZones`. In `plantZone`, set
  `vernalizationIncluded` from the catalog crop. Add a one-day parity test
  between four `advanceZoneTick` calls and one `quarterlyCropGdd` call for the
  same winter wheat stand and weather.

#### M4. Flowering/maturity projections are flat-rate and recomputed from planting day, not from observed progress or weather

- **Status:** Partially resolved (stage 6 gap from the previous report; now
  labelled, still disconnected).
- **Evidence (source-verified):** `advanceCropStandTick` recomputes
  `predictedFloweringDay: predictedFloweringDayFor({ plantingDay, gddTarget })`
  every tick with the default `CALIBRATED_DAILY_GDD` (12)
  (`phenology.ts` ~755-758, ~15). Field status publishes it with
  `assumedGddPerDay` and `basis: 'fixed mean GDD/day from planting'`
  (`observability.ts` ~713-722) - honest but unchanged. The weather-driven
  parameter `dailyGddByDay` (`phenology.ts` ~22-71) and
  `#projectedAnthesisDayPercentiles` (~78-104) have no production caller
  (grep: only internal uses). `#frostEscapeProjectionFor` (~127-162) uses the
  same flat rate.
- **Impact:** A stand that is behind schedule still advertises the original flowering date; an agent planning heat/pollination windows is misled by many days.
- **Fix:** At observation time, build a `dailyGddByDay` series from the bounded
  7-day forecast (using the stand's base/upper and field-local temperatures)
  plus a normal-GDD tail, and pass it to `predictedFloweringDayFor`; label the
  basis (`forecast+normal`). Alternatively project from the stand's own
  `qualityHistory` mean `growthGdd` and label it `observed-mean`. Feed the same
  samples to `projectedAnthesisDayPercentiles` in the planting decision. Do not
  leave the weather-driven parameters uncalled.

#### M5. The solar clear-sky envelope is seasonally phase-shifted

- **Status:** New.
- **Evidence (source-verified):** `src/farmbench/engine/weather.ts#clearSkySolarMj`
  (~409-416) is `8 + 12 * sin(day / 365 * pi)` on run days, peaking at run day
  ~182 (late August) instead of the June solstice (~run day 113). The annual
  mean is normalized to `AMES_ANCHOR.solarMjPerM2PerDay`, so the total is
  anchored but the seasonality is two months late. This feeds
  `DailyWeather.solarMj` (~459-468) and therefore `solarGddModifier` for winter
  wheat, the published weather view and `solarAnchorGapMj`.
- **Impact:** Spring solar is systematically understated and autumn overstated,
  compounding H1 in the same direction for fall-planted crops.
- **Fix:** Derive the envelope from the calendar date (declination) as day
  length is - e.g. reuse a shared solar-declination helper - or interpolate the
  Ames monthly solar normals from the catalog. Add a test that monthly mean
  solar peaks in June and is lowest in December.

### Low

#### L3. `amesSolarAnchorGapMm` returns MJ, and the unit leaks into the published field

- **Status:** New.
- **Evidence (source-verified):**
  `src/farmbench/engine/calibrated-weather.ts#amesSolarAnchorGapMm` (~44-50)
  returns `liveMeanSolarMj - AMES_ANCHOR.solarMjPerM2PerDay` (MJ/m2/day) but is
  named `Mm`; `weather.ts#amesSolarAnchorGapForRun` (~2184-2191) and
  `observe-views.ts` (~106 import, ~2310 as `solarAnchorGapMj`) consume it.
- **Fix:** Rename to `amesSolarAnchorGapMj` and update the two callers.

#### L4. The light/thermal constants are unregistered provisional literals

- **Status:** New.
- **Evidence (source-verified):** `VERNALIZATION_REQUIRED_CHILLING_HOURS = 600`
  (`phenology.ts` ~201), `CHILLING_SOIL_TEMP_C = 7`,
  `WARM_NIGHT_CHILL_SHARE = 0.15`, `WINTER_WHEAT_CRITICAL_DAY_HOURS = 12`,
  `WINTER_WHEAT_PHOTOPERIOD_SENSITIVITY = 0.5`
  (`chill-photoperiod.ts` ~8-17, the last marked "provisional, pending M13-10"),
  and `SOLAR_GDD_SENSITIVITY_BY_RESPONSE_CLASS = { long_day: 0.15, day_neutral: 0.1 }`
  (`agronomy.ts` ~301-306). None appears in
  `src/farmbench/catalog/provisional.ts#PROVISIONAL_REGISTER` or
  `source-register.ts` (grep finds no entry).
- **Impact:** An agent or reader cannot see a source, confidence or calibration
  band for the numbers that decide light pacing; they can silently drift.
- **Fix:** Register each constant with source and confidence (or a calibration
  test band) in `PROVISIONAL_REGISTER`/`SOURCE_REGISTER`, and cite it from
  `lat.md/crops.md#Crop development`.

#### L5. `latitudeDeg` is advertised on `set_field_layout`/`set_field_microclimate` but never read or echoed

- **Status:** New.
- **Evidence (source-verified):**
  `src/farmbench/tools/input-schema-fallbacks.json` declares
  `set_field_layout: ["action","fieldId","field_id","latitudeDeg","locationM"]`,
  but `src/farmbench/tools/registry/quotes.ts#setFieldMicroclimate` (~1001-1092)
  reads only elevation/frost/drydown/hail/location and returns no `ignoredArgs`.
  Day length is fixed to `DAYLIGHT_LATITUDE_DEG` (the anchor).
- **Impact:** An agent that tries to change the farm's latitude to plan a
  different photoperiod gets a silent no-op.
- **Fix:** Drop `latitudeDeg` from the per-tool argument list, or persist it on
  the field and use it in the day-length call (then echo it). Dropping is the
  smaller change while the anchor is a single fixed location.

#### L6. Light/GDD observation vocabulary is merged into every generated tool schema but no handler reads it

- **Status:** New.
- **Evidence (source-verified):**
  `ENV_READINESS_HANDLER_ARG_KEYS` (`input-schema-fallbacks.ts` ~802, entries
  ~889-899: `solarMj`, `dayLengthHours`, `baseTempC`, `upperTempC`, `gddTarget`,
  `gddFraction`, `vernalizationFraction`, `photoperiodFactor`, `gddToFlowering`,
  `predictedFloweringDay`, `forecastMaxTempCAtFlowering`) is merged into
  `V3_HANDLER_ARG_KEYS` (~1119) and hence `COMMON_TOOL_ARG_KEYS` (~1199-1201),
  which `fallbackArgKeysFor` adds to every generated schema. Grep finds no
  handler reading any of these keys; under the ignored-argument policy common
  keys are only "provisionally honoured" in the default mode
  (`lat.md/tool-domains.md#Schema fallbacks`).
- **Impact:** Every schema-less tool advertises light/thermal fields that are
  silently ignored, and the same names appear as both inputs and outputs.
- **Fix:** Remove these readout names from `ENV_READINESS_HANDLER_ARG_KEYS` (or
  move them to a read-only observation key list not merged into
  `COMMON_TOOL_ARG_KEYS`), keeping only keys a handler actually reads.

#### L7. `cropSolarForDay` fabricates seeded solar when the radiation input is missing

- **Status:** New.
- **Evidence (source-verified):** `agronomy.ts#cropSolarForDay` (~315-336) falls
  back to `baselineSolarMj * (0.7 + 0.6 * uniform(seed, 'weather', day, 'crop-solar', 0))`
  when `solarMj` is omitted. The only production caller (`quarterlyCropGdd`)
  passes it for the long-day class with a real `solarMj`; the fallback is
  reachable only from tests or a future caller.
- **Impact:** A missing radiation input would silently become plausible-looking
  synthetic weather instead of a neutral factor or an error, and it consumes the
  shared `weather` stream under a new phase.
- **Fix:** Require `solarMj`, or return `{ solarMj: baselineSolarMj, ... }`
  (factor 1) when absent; keep the seeded variant in a test helper.

#### L8. Two independent flat-rate constants for 12 GDD/day

- **Status:** New.
- **Evidence (source-verified):** `CALIBRATED_DAILY_GDD = 12`
  (`phenology.ts` ~15) and `SEASON_GDD_PER_DAY = 12` (`varieties.ts` ~244) feed
  `predictedFloweringDayFor` and `remainingSeasonGddForDay` respectively.
- **Impact:** Recalibrating one leaves the other stale, so flowering and variety
  advisories can disagree.
- **Fix:** `SEASON_GDD_PER_DAY = CALIBRATED_DAILY_GDD` (import) or delete one.

#### L9. Horizon and vernalization hints are not actionable in-session

- **Status:** New.
- **Evidence (source-verified):**
  `harvestHorizonNotice.enablingTool` is `'season --days 730'`
  (`observability.ts` ~1087 and ~1899) - a CLI invocation
  (`src/farmbench/cli.ts` ~45, `season/cli.ts` ~726), not a tool the agent can
  call mid-run. `vernalizationReadout.enablingTool` is `'get_field_status'`
  (`observe-views.ts` ~757), the tool already being used, while the only real
  in-run action is to terminate the crop.
- **Impact:** An agent is pointed at actions it cannot take, which weakens the otherwise good horizon disclosure in C1.
- **Fix:** Put `season --days 730` under an `operatorAction` field (with a note
  that it is outside the agent's tool surface), and make the vernalization hint
  either actionable (`terminate_crop`/`get_crop_guide`) or absent with a
  `noInRunAction: true` marker.

## Checked and working

- `gddForDay` is real daily thermal time with base and upper cutoff, and the
  upper cutoff is now disclosed per stand and in the crop guide.
- `stageForGdd`/`stageForStandGdd` drive stage state that gates kill, pest,
  harvest and flower-cut windows.
- `vernalizationProgress` and `photoperiodFactor` gate the long-day crop in the
  live tick, with cumulative chill persisted nightly from soil temperature.
- `solarGddModifier` is reached in the live degree-day path for the long-day
  class, and `SOLAR_GDD_SENSITIVITY_BY_RESPONSE_CLASS` bounds it.
- Winter wheat's harvest horizon is now disclosed at planting, in field status
  and in the crop guide, instead of being a silent trap.
