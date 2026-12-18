# Findings and fixes - dryland water stress (re-audit)

Re-audited against the current tree after remediation. Evidence is
**source-verified** (I read the cited file/symbol) or **committed-artifact**
(repo test/doc/baseline). No runtime probe, season run or test execution was
performed for this re-audit; no finding below rests on runtime evidence.

Convention: each finding carries its status - **carried** (was in the previous
audit) or **new** - and the previous id where it maps onto one.

## Resolved since previous audit

None of the six findings in the previous `findings-and-fixes.md` is fully
resolved in the current tree (H1, M1, M2, M3, L1, L2 all remain; see below).

The prompt-author claim "W-03 resolved: `cropCoefficient` is consumed in the ET
path" is verified for *consumption* - `src/farmbench/engine/agronomy.ts#createAgronomySystem`
calls `cropCoefficient(...)` at ~line 1937 - but W-03 is not one of this
folder's six findings, and consumption does not address **M1**: the function
still ignores its `cropId` argument. The other prompt-author claims
("drought detection, stage Ky and public drought arming are live") also check
out: `droughtActiveForState` is used in the tick, `WATER_STRESS_KY` is applied in
the whole-field path, and `arm_disaster_campaign` with `eventId` reaches
`armCatalogEvent`. The prompt note's "[High] the `irrigated` flag remains
inert" is contradicted by source: the flag is read at ~1941-1954 and the 0.85
branch is live whenever a whole-field stand exists (see H1).

## Critical

### C1. The stage-weighted ET-deficit channel never reaches zoned stands, and the canonical opening is zoned

- Status: **new**. Evidence: **source-verified** + **committed-artifact**.
- Evidence:
  - Every opening field carries realism zones:
    `src/farmbench/engine/run-config.ts#SPATIAL_DEFAULTS` (lines ~82-86:
    `zonesEnabled: true`) and `src/farmbench/engine/scenario.ts` lines ~729-750
    (`buildOpeningStripZonesForField` then `attachRealismZonesToField` on
    F-001, unconditionally). `lat.md/spatial-realism.md` line 13 states the same.
  - Planting and harvest fan out to those zones whenever `field.zones` exists:
    `src/farmbench/tools/registry-work-order-planting.ts` lines ~826-840 and
    `src/farmbench/tools/registry-work-order-harvest.ts` lines ~258-262.
  - The agronomy zone pass supplies **no** `quality` input:
    `src/farmbench/engine/agronomy.ts#createAgronomySystem` lines ~2123-2169
    (`advanceAllZones(field.zones..., { day, yearIndex, phase, tMinC, tMaxC,
    gddScale, soilTempC, frostMinC, protectedBufferC, guardedLastNight,
    frostGuardSurvivalFactor, wfps, pondDepthMm, floodActive, hailIntensity,
    droughtActive, domeLossPerDay })`).
  - `src/farmbench/engine/crop-zones.ts#advanceZoneTick` lines ~800-820
    therefore defaults every quality channel, including
    `waterQuality: input.quality?.waterQuality ?? 1`. `advanceAllZones`
    (lines ~851-871) is the only caller, so nothing else supplies it.
  - Zone stands are what settles harvest:
    `src/farmbench/engine/crop-zone-commit.ts#settleZonedHarvest` (line ~307)
    called at ~1062-1076 from the zoned D/E commit.
  - The whole-field path (`src/farmbench/engine/crop-completion.ts#advanceFieldCrop`
    lines ~1848-1870) returns immediately when `field.cropStand` is undefined.
    Zoned planting writes only `zone.cropStand`
    (`src/farmbench/engine/crop-zones.ts#plantZone` ~576-600); nothing in
    `crop-zone-commit.ts` writes a field-level stand.
  - The repo already documents this gap for the drought kill gate:
    `tests/unit/engine/enh-zone-kill-gates.test.ts` lines ~239-256
    ("remaining gap: neutral zone water quality cannot arm the drought kill ...
    the agronomy tick passes no per-zone water-quality channel").
- Impact: in the default run shape, the ET-deficit/Ky water quality is computed
  on a whole-field stand that does not exist, while the crops that actually
  yield and sell settle from zone stands whose water quality is permanently 1.
  Drought then only reaches zoned crops through non-water kill gates (frost,
  drown, hail, heat) - the stage-weighted water-stress mechanic is effectively
  cosmetic for the default configuration. The same default-1 path also
  bypasses nutrient, pest, physical and management quality for zones, which is
  beyond this lens but explains why the water finding is not isolated.
- Fix: in the agronomy field pass, compute the water channel once per field
  (as it already does) and forward it, plus the settled nutrient/pest/physical
  channels, as `quality` into `advanceAllZones` - per zone when zone soils
  differ (`field.zoneSoils`). Alternatively make `advanceZoneTick` delegate to
  the whole-field quality computation instead of defaulting to 1. Add a test
  that a zoned corn stand under a drought has `waterQuality < 1` and a lower
  `cumulativeQuality` at `settleZonedHarvest` than a wet control.

## High

### H1. The `irrigated` flag is season-sticky, double-counts irrigation, and is set by a zero-volume water-round chore

- Status: **carried** (previous H1). Evidence: **source-verified**.
- Evidence:
  - `src/farmbench/engine/agronomy.ts#createAgronomySystem` lines ~1941-1945
    derives `irrigated` as *any* irrigation event for the field in the current
    year (`(state.water?.irrigationEvents ?? []).some(event =>
    event.fieldId === field.id && event.yearIndex === clock.yearIndex)`).
  - `src/farmbench/engine/agronomy.ts#etWaterQualityFactor` lines ~182-197
    returns `counterfactual.irrigatedFactor` when true;
    `#etWaterQualityCounterfactual` lines ~252-257 computes that branch with
    `etPotentialMm * 0.85`.
  - Real irrigation already adds water to the soil and is appended as an
    event with `yearIndex` (`src/farmbench/engine/water-rights.ts` lines
    ~1938-1953).
  - A labour chore also appends an event with zero water:
    `src/farmbench/tools/registry/labor.ts` `assign_task` description
    (~1124) and `applyChoreEffect` (~166-172) call
    `src/farmbench/engine/water-operations.ts#recordWateringRound` (~192-231),
    which writes `volumeMl: 0, energyKwh: 0, costCents: 0` into
    `water.irrigationEvents`. `tests/unit/workerfixes-hire-delegation.test.ts`
    lines ~209-227 pins that a `water_round` writes an irrigation event.
  - The pinning test for the ET branch
    (`tests/unit/engine/v3-water-irrigation-fixes.test.ts` lines ~335-352)
    cannot catch the 0.85 effect because both sides clamp to 0 at its chosen
    ET values.
- Impact: one irrigation pass - or one routine `water_round` chore that applies
  no water - cuts the ET-potential denominator by 15% for the rest of the year
  on every day, on top of the real soil-water benefit. The previous audit
  ranked this High; the prompt note calling the flag "inert" is wrong. Note
  that under C1 the branch is only reachable on whole-field stands.
- Fix: derive `irrigated` per tick from water actually applied this tick (or
  drop the 0.85 potential adjustment and let `etActualMm` from real soil water
  carry irrigation), and make `recordWateringRound` not write an irrigation
  event (or tag it `kind: 'chore'` and exclude it). Add a regression test that
  a single early irrigation does not change Ky on a later dry day, with ET
  values that do not clamp.

### H2. Kc enters only the ET-potential denominator; actual ET is capped at reference et0, so high-Kc stages show a phantom deficit in wet soil

- Status: **new**. Evidence: **source-verified**.
- Evidence:
  - `src/farmbench/engine/agronomy.ts` lines ~1937-1952: `cropKc =
    cropCoefficient(...)`, `etPotentialMm = (localWeather.et0Mm *
    (droughtForEt ? 1.5 : 1) * cropKc) / 4`, while `etActualMm` is
    `soilWeatherFlux.waterFlux.evapotranspirationMm`.
  - `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil`
    lines ~319-326 passes `et0Mm: (localWeather.et0Mm * (drought ? 1.5 : 1)) /
    4` to `updateSoilWithFlux` - no `cropKc`.
  - `src/farmbench/engine/soil.ts#updateSoilWithFlux` lines ~564-565 bounds ET
    by `update.et0Mm` (the reference value), so actual ET can never reach
    `Kc * et0` when `Kc > 1`.
  - `src/farmbench/engine/weather.ts#CROP_COEFFICIENT_STAGE_BANDS` lines
    ~1728-1735: flowering Kc is 1.15.
- Impact: at flowering the ratio is at most `1/1.15 = 0.87` even on saturated
  soil. For corn at flowering (Ky 1.5) the water channel is at most
  `1 - 1.5 * 0.13 = 0.805`, below the 0.85 threshold that raises the
  water-stress alert (`src/farmbench/engine/observe-alerts.ts` lines
  ~1611-1634). A well-watered crop is therefore penalised - and warned about
  irrigation - purely because its Kc exceeds 1, and the "stage-weighted"
  signal is partly an artifact of Kc rather than a real ET deficit. This is
  the whole-field path; under C1 the default zoned path never applies the
  channel at all.
- Fix: apply Kc to the ET demand in the soil-water flux (`et0Mm: et0 * Kc / 4`
  in `settleFieldWeatherAndSoil`, or divide ETa by Kc in the ratio), so a
  non-water-limited crop has `ETa == ETm` and ratio 1. Add a saturated-soil
  flowering regression asserting the factor is ~1.

## Medium

### M1. `cropCoefficient` ignores the crop id

- Status: **carried** (previous M1). Evidence: **source-verified**.
- Evidence: `src/farmbench/engine/weather.ts#cropCoefficient` lines
  ~1737-1743 returns `CROP_COEFFICIENT_STAGE_BANDS[stage] ?? 1` and never reads
  `cropId` beyond the undefined guard; the band table (~1728-1735) is keyed by
  stage only and has no provenance note.
- Impact: ET demand is stage-only; corn and soybean share Kc at the same
  stage, so the "crop coefficient" encodes no crop-specific water use.
- Fix: key the band table by crop family (e.g.
  `Record<CropId, Record<stage, number>>`) with a provenance comment, or drop
  the unused parameter and document the stage-only model.

### M2. Three drought notions applied inconsistently (event, event-or-regime, event-only)

- Status: **carried** (previous M2). Evidence: **source-verified**.
- Evidence:
  - `src/farmbench/engine/agronomy.ts#createAgronomySystem` lines ~1275-1280:
    `drought` is `isEventActive(state.events, 'drought', ticks)` while
    `droughtForEt` is `droughtActiveForState(state, clock)` (event **or**
    regime).
  - `drought` drives rain zeroing, runoff zeroing and 1.5x ET in the soil flux
    (`src/farmbench/engine/agronomy-field-weather.ts` lines ~176, ~304, ~321).
  - `droughtForEt` drives the 1.5x ET-potential denominator only
    (`agronomy.ts` line ~1952).
  - The kill gate uses the event-only flag (`agronomy.ts` lines ~1896-1900).
  - `src/farmbench/engine/water-rights.ts#droughtSeverityForState` lines
    ~393-401 is event-only, ignoring the regime entirely.
- Impact: a drought *regime* without an event raises the Ky denominator 1.5x
  without raising actual ET (extra penalty, no extra drying), does not arm
  drought kill, and does not cut water availability. A drought *event* does
  all four. The same word means three different things across the tick.
- Fix: resolve one `droughtNow` (event or regime) in the tick and thread it
  through soil flux, ET potential, kill gate and severity; or document why the
  event and regime scopes deliberately differ and expose both to the agent.

### M3. No joined "days to stress" decision view

- Status: **carried** (previous M3). Evidence: **source-verified**.
- Evidence: no symbol matching `daysToStress`/`daysUntilStress` exists anywhere
  in `src/` (grep). `src/farmbench/engine/agronomy.ts#waterStressKyDiagnostics`
  lines ~205-216 returns only `{ky, kyStageFallback}`.
  `get_field_status` (`src/farmbench/tools/registry/observability.ts` lines
  ~940-971) publishes Ky, `etDeficitFactor` and `etDemandMm`, but not Kc,
  available water or the critical-stage calendar; `get_field_status` also omits
  field capacity/wilting point (only the full observation has them via
  `src/farmbench/engine/observe-views.ts` lines ~3642-3643).
- Impact: the agent must combine soil water, Kc, forecast ET and stage Ky by
  hand, and cannot do so without Kc or the FC/WP pair. It cannot answer "how
  many days until this stage is stressed?" before yield is lost.
- Fix: publish `availableWaterMm` (`waterMm - wiltingPointMm`),
  `etDemandMm` at `Kc * et0` and `daysToStress = availableWater /
  max(0.1, demand - actual)` beside the Ky readout, plus the crop's
  critical-stage days from the catalog.

### M4. Published ET fields are derived, not settled, and disagree with each other

- Status: **new**. Evidence: **source-verified**.
- Evidence:
  - `src/farmbench/engine/observe-views.ts` lines ~3872-3886 publish
    `etActualMm = et0Mm * etDeficitFactor` and `etDeficitMm = et0Mm * (1 -
    etDeficitFactor)`; `src/farmbench/tools/registry/observability.ts` lines
    ~954-971 repeat the same derivation in `get_field_status`.
  - `etDeficitFactor` is the stored `waterChannel`
    (`agronomy.ts` line ~1987) which is `min(legacyWaterQuality, Ky branch)`,
    captured *before* the flood and amendment multipliers applied to the stand
    at ~2011-2016. The `waterStressKy` field beside it is the pure Ky from
    `waterStressKyDiagnostics`, a different number.
  - Neither `etPotentialMm` nor the derived `etActualMm` is the Kc-scaled
    potential or the settled flux (see H2).
- Impact: an agent reading these rows believes it is seeing actual water use
  and deficit, but it is seeing a yield factor re-multiplied by et0, plus two
  other factors that can differ. For amended or flooded fields the published
  `etDeficitFactor` is not the applied water quality at all.
- Fix: publish the applied `waterQuality` (the exact value passed to
  `advanceFieldCrop`), the real settled flux (with L1), the Kc-scaled
  `etPotentialMm`, and rename `etDeficitFactor` to a yield-factor label; keep
  `waterStressKy` separate and explain the three in the schema description.

### M5. A drought event is invisible in weather reads and the rain record while settlement zeroes rain and raises ET

- Status: **new**. Evidence: **source-verified**.
- Evidence:
  - Settlement: `src/farmbench/engine/agronomy-field-weather.ts` line ~304
    (`precipitationMm = drought ? 0 : localWeather.precipMm / 4`) and line
    ~321 (1.5x et0).
  - Observation: `src/farmbench/engine/observe-views.ts` lines ~2281-2285
    publish `todayWeather.precipMm` and `todayWeather.et0Mm` untouched, and
    `src/farmbench/engine/agronomy.ts` lines ~1564-1566 write
    `nextFieldRainAccumulator(field, localWeather.precipMm)` - the raw weather
    rain, not the zeroed settlement rain. `get_weather_forecast`
    (`src/farmbench/tools/registry/observe.ts` ~500-560) forecasts the same
    unadjusted weather.
- Impact: during a declared drought the agent sees rain in the field record
  and the forecast, and an unraised ET demand, while the soil receives no
  rain and loses water 1.5x faster. Its planning input contradicts the
  simulation exactly when it matters.
- Fix: publish an effective-weather view (drought-adjusted precipitation and
  ET) beside the raw weather, and feed the rain accumulator from the same
  effective precipitation the soil received - or stop zeroing rain in the soil
  flux and let the weather draw be the only source.

### M6. The water-stress alert routes the agent to a soil-test tool and tells a rainfed farm to check irrigation

- Status: **new**. Evidence: **source-verified**.
- Evidence: `src/farmbench/engine/observe-alerts.ts` lines ~1611-1634 raise
  `crop:water_stress:<field>` with `message: "... ET deficit factor ...; check
  irrigation"` and `enablingTool: 'get_soil_report'`. `get_soil_report`
  (`src/farmbench/tools/registry/observe.ts` lines ~905-910) returns
  soil-test history and a texture prior - no soil water, ET or Ky.
- Impact: the one alert that fires for drought points at a tool that cannot
  explain it, and recommends irrigation on a farm whose lens deliberately has
  no irrigation rescue. Combined with H2 the alert can fire on a wet field.
- Fix: set `enablingTool: 'get_field_status'`, include soil water, available
  water and ET demand in the alert data, and make the message rainfed-aware
  ("no irrigation rescue - consider insurance or replant").

### M7. Catalog crops with no Ky entry publish Ky 0 and a "fallback" flag while still paying the linear availability index

- Status: **new**. Evidence: **source-verified**.
- Evidence: `src/farmbench/engine/yield.ts#WATER_STRESS_KY` lines ~199-221
  has no entry for `pumpkin` (a catalog crop,
  `src/farmbench/catalog/data/crops/pumpkin.json`).
  `#waterStressCropIdFor` (~226-250) returns undefined for it, and
  `src/farmbench/engine/agronomy.ts#waterStressKyDiagnostics` (~205-216)
  returns `{ky: 0, kyStageFallback: true}`. The applied water channel is still
  `min(1 - waterStress(soil), ...)` (`agronomy.ts` ~1949), i.e. the linear
  available-water fraction, so the crop is stressed but the published Ky says
  zero. `waterStressCropIdFor` also lists `rye` and `spring_wheat`, which have
  no catalog crop file - dead branches.
- Impact: an agent planting pumpkin sees `waterStressKy: 0` and may read it as
  "no drought risk" while the uncalibrated availability index drives real
  loss; no stage weighting is possible for that crop.
- Fix: add a provisional pumpkin Ky entry (or return `ky: null` plus
  `mapped: false` and state that only the availability index applies), and
  remove the dead crop-id branches or add the catalog crops.

## Low

### L1. Per-tick Kc/ET flux and seasonal ETa/ETm are not persisted

- Status: **carried** (previous L1). Evidence: **source-verified**.
- Evidence: `SoilWaterFlux` is consumed transiently in
  `src/farmbench/engine/agronomy-field-weather.ts` and `agronomy.ts` (~1950)
  and never stored; the stand carries only the latest `etDeficitFactor`
  (`src/farmbench/engine/phenology.ts` line ~291). No `waterFlux` field exists
  in `src/farmbench/engine/state/`.
- Fix: persist the last `SoilWaterFlux` and running seasonal ETa/ETm sums on
  the stand (or a harvest summary row) for post-season attribution.

### L2. Harvest explain does not itemise the water channel

- Status: **carried** (previous L2). Evidence: **source-verified**.
- Evidence: `src/farmbench/engine/observe-views.ts#harvestExplainView` lines
  ~2970-3327 push stand-quality, harvest-moisture-loss, shatter-loss,
  harvest-quality, soil-grading, pollination, excess-nitrogen,
  disease-pressure, sprout-damage and forage-maturity - no water/ET row. The
  water channel is only inside the aggregate `stand-quality` row
  (`1 - cumulativeQuality`).
- Fix: add a `water-et-deficit` limiter row built from the seasonal water
  quality mean (with L1) and its loss share, labelled with the Ky stage.

### L3. A unit test asserts canola has no Ky mapping while the source maps it

- Status: **new**. Evidence: **source-verified**.
- Evidence: `tests/unit/engine/v3-water-irrigation-fixes.test.ts` line ~329
  expects `waterStressCropIdFor('canola')` to be undefined, but
  `src/farmbench/engine/yield.ts#waterStressCropIdFor` line ~235 returns
  `'canola'` (and `WATER_STRESS_KY.canola` exists at ~206).
- Impact: the test cannot pass as written; either the suite is red or the
  canola entry is uncommitted remediation the test has not followed.
- Fix: update the assertion to `'canola'` and pin its flowering Ky.

### L4. Water clamped to field capacity is discarded without being reported as drainage

- Status: **new**. Evidence: **source-verified**.
- Evidence: `src/farmbench/engine/soil.ts#updateSoilWithFlux` lines ~545-569:
  gravity drainage removes only `hoursScale` (0.25 at `hours: 6`) of the
  excess, then `waterMm = Math.min(fieldCapacityMm, ...)` silently discards
  the remainder. `waterFlux.drainageMm` (~580-592) reports only the slow
  gravity/tile amount.
- Impact: on a heavy-rain tick the published drainage (and the leaching term
  derived from it) understates water leaving the profile by most of the
  excess. Soil water itself stays bounded.
- Fix: include the clamp discard in `drainageMm` (or a named
  `capacityOverflowMm`), or drain the full excess and keep `hoursScale` for a
  separate slow-drainage path.

## Checked and working

- Daily soil water is stepped by infiltration, ET and drainage in
  `updateSoilWithFlux`, not held constant.
- `WATER_STRESS_KY` is stage-weighted and `etDeficitYieldFactor` applies
  `1 - Ky * (1 - ETa/ETm)` on the whole-field path.
- The whole-field chain reaches settlement: `waterQuality` -> daily quality ->
  `cumulativeQuality` -> `biologicalYield` -> `harvestedYield`
  (`src/farmbench/engine/phenology.ts` ~816, `crop-completion-harvest.ts`
  ~676-834).
- Drought is reachable both as a seeded event and as a climate regime, and
  `arm_disaster_campaign` with `eventId` publicly arms it
  (`src/farmbench/engine/events.ts#armCatalogEvent`; `eventId`/`startDay` are
  in the generated schema via `COMMON_TOOL_ARG_KEYS`).
- `waterStressKyDiagnostics` is exposed through `get_field_status` and the
  field observation.
- The drought effect needs no irrigation action; the rainfed branch is the
  default.
