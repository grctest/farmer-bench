# Findings and fixes - humidity, leaf wetness, disease

Source-verified unless labelled otherwise. **No runtime probe was run in this
audit**: it is a static re-audit of current `src/` against the prompt and the
previous report. Evidence labels: **source-verified** (read in current `src/`),
**committed-artifact** (checked-in JSON/docs), **historical** (prior report
only).

## Resolved since the previous audit

- **None.** All six previous findings (M1, M2, L1, L2, L3, L4) remain open; see
  the disposition table.
- Prompt-claim check (not a previous finding):
  - "Y-01 narrowed: `economicThreshold` is now published by `scout_field`" -
    **verified**. `src/farmbench/tools/registry/field-work-advisory.ts#pestEpidemiologyAdvice`
    returns `economicThreshold: treatment.economicThreshold` (line 271) from
    `src/farmbench/engine/pests.ts#pestTreatmentDecision`, and `scout_field`
    persists it in the scouting entry
    (`src/farmbench/tools/registry/field-work.ts`, lines 932-940).
  - "Y-03 severity factor is live" - **verified only partly**.
    `src/farmbench/engine/yield.ts#diseaseSeverityYieldFactor` is called by
    whole-field harvest (`src/farmbench/engine/crop-completion-harvest.ts`,
    lines 333-336, 1209-1212) and by zoned harvest for wheat/barley and dry
    bean/sunflower (`src/farmbench/engine/crop-zone-commit.ts`, lines 491-510).
    It is **not** reached for corn, soybean or potato on the zoned path
    (N1).
  - "Observation weather is regime-aware" - **verified** in
    `src/farmbench/engine/observe-alerts.ts#pestForecastAlerts` (passes
    `climate` to `forecastWeatherWithConfidence`) and in
    `field-work-advisory.ts#pestEpidemiologyAdvice`, but the forecast alert
    itself is non-functional (N2, N3).

## Disposition of previous findings

| ID | Finding | Disposition | Current evidence |
|---|---|---|---|
| M1 | Infection pressure published only after settlement prices it | **Still present** | `agronomy.ts#createAgronomySystem` folds it into `pestQ` (lines 1691-1754) before writing telemetry (lines 1960-1995, applied at 2081). The only forward signals are the non-functional `pestForecastAlerts` (N2/N3) and the single-day-GDD scout forecast (N3). |
| M2 | Daily leaf wetness consumed four times per day | **Still present** | `crop-zones.ts#cropWeatherStress` recomputes `leafWetnessHours` from the same daily weather on every agronomy tick; there is no day cache or phase weighting. |
| L1 | Dew model ignores wind and cloud | **Still present** | `pests.ts#leafWetnessHours` takes only `precipMm`, `tMinC`, `tMaxC`, `humidityPct` (lines 878-903); `windMs`/`solarMj` are available on `DailyWeather` but never passed. |
| L2 | Humidity has no day-to-day persistence (and no VPD readout) | **Still present** | `weather.ts#relativeHumidityForDay` draws an independent `uniform(... 'humidity', 0)` anomaly each day (line 540). `harvest-moisture.ts#vaporPressureDeficitKpa` is the only VPD helper and is not published in the weather/field read. |
| L3 | Inoculum is a field-history count proxy | **Still present** | `crop-zones.ts#cropWeatherStress` uses `min(1, fieldHistory.filter(rec => rec.cropId === stand.cropId).length / 3)` (lines 1940-1945). |
| L4 | Greenhouse exchange ignores the climate regime | **Still present** | `greenhouse-climate.ts` calls `dailyWeather(seed, day)` with no regime in `#greenhouseDiseaseFactorForDay` (line 237), `#greenhouseSettlementDiseaseFactor` (line 267), `#greenhouseEnergyFactorForDay` (line 290) and `#advanceGreenhouseNight` (line 468). |

## Open findings

### High

#### M1. Infection pressure is still published only after it is priced into quality

- **Previous ID:** M1 (still present; re-ranked from Medium to High because the
  prompt records it as the remaining High caveat and the attempted forward
  mitigation is non-functional). The prompt's remaining High caveat matches
  this.
- **Evidence (source-verified):**
  `src/farmbench/engine/agronomy.ts#createAgronomySystem` computes
  `pestQ` with `fieldPestQuality(...)` (lines 1691-1754), where the disease
  factor is `greenhouseSettlementDiseaseFactor(...) * (1 + 0.5 * infectionPressure)`
  (lines 1743-1750), and only afterwards builds `telemetry`
  (`infectionPressure > 0 ? { infectionPressure, leafWetnessHours } : {}`,
  lines 1980-1982) and applies it with `withStandTelemetry` (line 2081).
  `get_field_status` and `get_disease_risk` read that persisted telemetry
  (`src/farmbench/tools/registry/observability.ts`, lines 685-686;
  `src/farmbench/tools/registry/quotes.ts`, lines 887-901).
- **Impact:** the agent first sees pressure after the day's quality loss is
  already booked, so it cannot time a spray before the event.
- **Fix:** add an advisory pre-tick projection to the field read: for the next
  1-3 days run `forecastWeatherWithConfidence` -> `leafWetnessHours` ->
  `diseaseInfectionPressure` with the same `profileForCropState`, canopy and
  inoculum inputs, publish it as `basis: 'advisory-projection'`,
  `settlementInput: false`, `enablingTool: 'spray_field'`, and keep the
  persisted post-tick value labelled as settled. Reuse the forecast code
  already in `field-work-advisory.ts#pestEpidemiologyAdvice`, but fix N3
  first.

#### N1. Humidity-driven disease telemetry exists only on whole-field stands, while the shipped mode harvests per zone

- **Evidence (source-verified):**
  - The only writer of `CropStand.infectionPressure`/`leafWetnessHours` is
    `src/farmbench/engine/agronomy.ts#createAgronomySystem` via
    `withStandTelemetry(settledField, telemetry)` (lines 1960-1995, 2081),
    and it targets `field.cropStand`.
  - `src/farmbench/engine/crop-zones.ts#advanceZoneTick` builds zone quality
    with `pestQuality: input.quality?.pestQuality ?? 1` (lines 800-820);
    `advanceAllZones` (lines 851-870) is called for zone stands from
    `agronomy.ts` (lines 2123-2175) and never computes infection pressure or
    leaf wetness.
  - `src/farmbench/engine/crop-zone-commit.ts#settleZonedHarvest` reads
    `stand.infectionPressure` from the zone stand for wheat/barley
    (line 489) and dry bean/sunflower (via `sclerotiniaDiseasePressure`,
    lines 503-510); zone stands never carry it, so those branches always read
    zero. Corn, soybean and potato have no disease branch there at all, while
    whole-field harvest prices them (`crop-completion-harvest.ts`, lines
    1165-1224).
  - Harvest is a zone D/E operation
    (`crop-zone-commit.ts#ZONE_DE_OPS`, lines 118-126) settled through
    `applyZoneDECommit` -> `settleZonedHarvest` (line 1065), and the harvest
    tool fans a whole-field harvest out to zone orders on zoned fields
    (`src/farmbench/tools/registry-work-order-harvest.ts`, lines 258-260,
    671-722).
  - Planting fans out to zones too
    (`src/farmbench/tools/registry-work-order-planting.ts`, lines 826-828,
    1946-1976, 2077-2085), so the field-level stand that the telemetry
    writer needs is not created by the normal annual-crop path.
  - `zone.diseaseLevel`, the other disease input to
    `src/farmbench/engine/spatial/grid-tick.ts` (lines 962-977), has no writer
    (only reads/roll-up/validation in `field-zones.ts`, `grid-tick.ts`,
    `crop-zone-commit.ts`), and `get_zone_detail` publishes it as always-null
    (`observability.ts`, lines 1346-1347).
  - Parity tests inject `infectionPressure` into synthetic zone stands
    (`tests/unit/engine/zoned-harvest-parity.test.ts`, lines 273-335), so they
    pin settlement math but not the missing production writer.
- **Impact:** on the shipped zones-enabled mode the persona's core channel -
  humidity -> leaf wetness -> infection pressure -> grade/yield/value - is
  bypassed for zoned crops. It is live only for a whole-field stand, which the
  normal planting path does not create.
- **Fix:** compute leaf wetness and infection pressure per zone in
  `advanceZoneTick` (same `cropWeatherStress` inputs from the field's local
  weather, the zone's own stage/GDD and the shared profile authority), persist
  them on `zone.cropStand`, and add the same corn/soybean/potato disease branch
  to `settleZonedHarvest` that `applyHarvestCompletion` has. Add a test that a
  zone stand ticked by `advanceAllZones` carries the telemetry into
  `settleZonedHarvest` without fixture injection.

#### N2. `pestForecastAlerts` throws a `RangeError` on day 365

- **Evidence (source-verified):**
  `src/farmbench/engine/observe-alerts.ts#pestForecastAlerts` sets
  `targetDay = Math.min(365, state.clock.day + 1)` and
  `horizonDays = Math.max(1, targetDay - state.clock.day)` (lines 2139-2147),
  then calls `forecastWeatherWithConfidence(seed, targetDay, horizonDays, state.clock.day, ...)`.
  On day 365 that is `(365, 1, 365)`, and
  `src/farmbench/engine/weather.ts#forecastWeather` throws when
  `targetDay - issuedDay !== horizonDays` (lines 627-634; `0 !== 1`).
  It is called unconditionally in the observation fan-in
  (`observe-views.ts`, lines 5077-5078) and there is no try/catch around
  `buildObservation`.
- **Impact:** any observation on day 365 of a year with a standing crop and a
  seed crashes the read (and the tool call or runner step that builds it).
- **Fix:** mirror the guard already used in
  `src/farmbench/engine/observe-views.ts` (lines 3740-3745): skip the forecast
  when `state.clock.day >= 365`, or use `horizonDays = targetDay - state.clock.day`
  with a `targetDay > state.clock.day` check before calling.

#### N3. Forward and advisory pressure are scaled by one day of degree-days against season-scale thresholds

- **Evidence (source-verified):**
  `src/farmbench/engine/observe-alerts.ts#pestForecastAlerts` derives
  `degreeDays` from a single forecast day
  (`max(0, min(upperTempC, meanC) - baseTempC)`, lines 2183-2187) then calls
  `pestDegreeDayPressure` (lines 2188-2192), which for disease routes through
  `pests.ts#diseaseInfectionPressure` (`pestDegreeDayShare = degreeDays / degreeDayThreshold`).
  The same single-day scaling feeds
  `field-work-advisory.ts#pestEpidemiologyAdvice`'s forecast
  (lines 226-237) and `pests.ts#pestAdvisoryPressure` (lines 1027-1046) via the
  scout's `degreeDays` (field-work-advisory lines 153-170).
  The largest possible one-day share is spider mite `25/300 = 0.083`
  (action threshold 0.18); the largest disease value is late blight
  `21.8/320 * 0.6 ~= 0.041` (action threshold 0.15). No profile can therefore
  cross its `actionThreshold` from a one-day degree-day total.
- **Impact:** (a) the next-day `pestForecastAlerts` can never fire, and its
  `severity: pressure >= 0.6` branch is unreachable; (b) a paid `scout_field`
  visit before the first positive persisted pressure records
  `treatment.treat: false`, and `sprayThresholdBlock`
  (`field-work-resistance.ts`, lines 195-207) then refuses the spray - the
  agent is locked out exactly when it wants to act pre-symptom.
- **Fix:** pass accumulated thermal time (`stand.gddAccrued` plus the forecast
  day's degree-days) to `pestDegreeDayPressure`/`pestAdvisoryPressure` in both
  call sites, or use `diseaseInfectionPressure` directly with the profile,
  canopy and inoculum. Add a test that a wet forecast on a susceptible stand
  can produce a forecast alert above the profile threshold.
- **Related (source-verified):** the same `pressure` variable in
  `pestEpidemiologyAdvice` is used for every guild, so when
  `stand.infectionPressure` is set a weed profile's herbicide decision is
  driven by disease pressure (field-work-advisory, lines 160-181). Pass the
  guild-relevant pressure instead.

### Medium

#### M2. Leaf wetness is daily but consumed four times per day

- **Previous ID:** M2 (still present).
- **Evidence (source-verified):**
  `src/farmbench/engine/crop-zones.ts#cropWeatherStress` computes
  `leafWetnessHoursValue` from the day's rain/tMin/tMax/RH on every agronomy
  tick, and `createAgronomySystem` calls it once per tick (four phases per
  day). Nothing caches it per stand/day or weights it by phase.
- **Fix:** compute the day's wetness once (cache keyed by field/day on the
  stand) and scale the per-phase pressure by elapsed time, or make wetness
  phase-aware from quarter-day precipitation.

#### N4. The pest alert's profit lens is a fixed crop-value proxy

- **Evidence (source-verified):**
  `pestObservationAlerts(state)` is called without a catalog in the
  observation fan-in (`src/farmbench/engine/observe-views.ts`, line 5077), so
  `catalog` is undefined and
  `cropValueCentsPerAcre = pestCropValueCentsPerAcre(crop) ?? PEST_ALERT_CROP_VALUE_CENTS_PER_ACRE`
  becomes the flat `100_000` (pests.ts, lines 693-711, 780-789). The economic
  threshold that decides `treat` is therefore the same for corn, potato and
  sunflower, and the alert does not publish the value it assumed.
- **Impact:** the alert can say "treat" too early on low-value crops and too
  late on high-value ones; the prompt's "profit lens is a fixed proxy" caveat
  is confirmed.
- **Fix:** pass `context.catalog` into `pestObservationAlerts` at the fan-in
  (the other alert builders already receive what they need), or derive crop
  value from the field's stand valuation, and include
  `cropValueCentsPerAcre` plus the computed threshold in the alert `data`.

#### N5. Stand disease telemetry is conditional and sticky: wetness is hidden when pressure is zero, and old values are never cleared

- **Evidence (source-verified):**
  `agronomy.ts` writes `infectionPressure` and `leafWetnessHours` only when
  `infectionPressure > 0` (lines 1980-1982). `withStandTelemetry`
  (`crop-zones.ts`, lines 1803-1814) merges only defined keys, and
  `advanceCropStandTick` spreads the prior stand (`phenology.ts`, line 746), so
  a value persists after the pressure falls to zero (dry weather, a fungicide,
  a stage change) until the next positive value overwrites it.
  - Stale-read consequence: the harvest fusarium branch
    (`crop-completion-harvest.ts`, lines 1136-1150), `get_field_status`,
    `get_disease_risk`, the spray-window alert
    (`observe-alerts.ts`, lines 1433-1443) and the explain block
    (`observe-views.ts`, line 3232) all read the sticky value.
  - Missing-wetness consequence: canola has no disease profile in
    `PEST_PROFILES`, so `leafWetnessHours` is always absent; the canola
    wet-night shatter credit `Math.round((stand.leafWetnessHours ?? 0) / 12)`
    is therefore always zero (`crop-completion-harvest.ts`, line 1258;
    `crop-zone-commit.ts`, line 460; `observe-alerts.ts`, line 1483).
- **Fix:** write `leafWetnessHours` unconditionally for every stand with a
  crop (it is a weather fact, not a disease-only value), and either always
  write `infectionPressure` (including `0`) or delete both keys when pressure
  is zero. Add a test that a dry day after a wet day clears the stand's
  pressure and keeps today's wetness.

#### N6. The settled profile id and the settled quality use two different pressure scales

- **Evidence (source-verified):** In `createAgronomySystem`, the profile that
  is persisted as `cropQuality.settledPestProfileId` is chosen from
  `pestPressureComponents(seed, day, fieldId, cropId, plantedDays, undefined, undefined, { weather })`
  (`agronomy.ts`, lines 1650-1678) - no profile, no stage, no degree-day share,
  so `pestWeatherGrowthFactor` uses its default 10/30 degC base/upper and
  12-hour wetness threshold. The quality that is actually booked comes from a
  second call inside `fieldPestQuality` with the selected profile, the stage
  and `{ degreeDays: stand.gddAccrued }` (lines 1694-1754; `fieldPestQuality`
  lines 1064-1108). Harvest later trusts the persisted id for its loss band
  (`crop-completion-harvest.ts`, lines 1348-1357, 1189-1213).
- **Impact:** the recorded profile can be an insect whose guild did not price
  the day, and harvest then falls back to the default 0.25 maximum loss for a
  disease instead of the profile's published band.
- **Fix:** compute the pressure components once, with the candidate profile,
  stage and accumulated GDD, and pass the same values to profile selection and
  to `fieldPestQuality`; persist the id of the profile whose pressure priced
  the tick.

#### N7. The same greenhouse has three different disease factors

- **Evidence (source-verified):**
  - field observation: `greenhouseDiseaseFactor({ humidityPct })` - stored
    humidity only (`observe-views.ts`, lines 3696-3717);
  - `manage_greenhouse status`:
    `greenhouseDiseaseFactorForDay(seed, day, climate)` - blends outside RH
    (`tools/registry/greenhouse.ts`, lines 235-242);
  - settlement: `greenhouseSettlementDiseaseFactor(seed, day, climate)` -
    blend plus degree-hour pressure (`agronomy.ts`, line 1745;
    `greenhouse-climate.ts`, lines 255-279).
- **Impact:** the agent can read a safe 1.0 in the observation while
  settlement charges a higher factor; there is no single number to plan
  against.
- **Fix:** make the observation publish `greenhouseSettlementDiseaseFactor`
  (or at least `greenhouseDiseaseFactorForDay`) with the same inputs, and
  label the stored-humidity curve separately if it is kept.

### Low

#### L1. Dew model ignores wind and cloud

- **Previous ID:** L1 (still present). `pests.ts#leafWetnessHours` (lines
  878-903) has no `windMs` or solar term.
- **Fix:** reduce dew hours by the day's `windMs` and cloud (solar) term.

#### L2. Humidity has no day-to-day persistence, and no VPD readout

- **Previous ID:** L2 (still present). `relativeHumidityForDay` (line 540)
  draws an independent anomaly; `vaporPressureDeficitKpa`
  (`harvest-moisture.ts`, line 111) is not surfaced in the weather/field read.
- **Fix:** use a bounded AR(1) or the existing wet-state Markov day to
  correlate the anomaly, and publish VPD beside humidity in the weather block.

#### L3. Inoculum is a history-count proxy

- **Previous ID:** L3 (still present). `crop-zones.ts#cropWeatherStress`,
  lines 1940-1945.
- **Fix:** derive inoculum from prior-season disease records or residue and
  disclose the proxy.

#### L4. Greenhouse weather reads bypass the regime-aware resolver

- **Previous ID:** L4 (still present). `dailyWeather` is called directly in
  `greenhouse-climate.ts` (lines 237, 267, 290, 468) and in many other
  settlement/observation paths (`crop-completion-harvest.ts` 1034/1322,
  `crop-zone-commit.ts` 377, `storage` aeration via `observability.ts` 257...).
  `lat.md/weather.md` line 11 says `weatherForStateRead` is "the single
  regime-aware resolver for every read path", which current code does not
  honour.
- **Fix:** route these reads through `weatherForRunDay`/`weatherForStateRead`
  with the persisted climate (as `field-work-advisory.ts` already does), and
  correct the doc sentence if any direct read is intentional.

#### N8. `pestObservationAlerts` ignores scouting age

- **Evidence (source-verified):** `pests.ts#pestObservationAlerts` takes the
  latest history entry and `pestScoutingAccumulatedPressure` windows entries
  relative to that latest entry, not to today (lines 249-275, 756-790). A
  scouting read from 60 days ago still raises a `spray_field` alert, while
  `sprayThresholdBlock` refuses a spray older than
  `SPRAY_SCOUT_FRESHNESS_DAYS = 45` (`field-work-resistance.ts`, line 13).
- **Fix:** skip or downgrade entries older than the spray freshness window
  and publish `scoutAgeDays`; when stale, set `enablingTool: 'scout_field'`
  instead of `spray_field`.

#### N9. `get_disease_risk` bands are uncalibrated constants

- **Evidence (source-verified):** `src/farmbench/tools/registry/quotes.ts#getDiseaseRisk`
  hard-codes `treat >= 0.5`, `watch >= 0.25` (lines 895-900) while profile
  `actionThreshold` values are 0.12-0.22 and the economic threshold is
  crop-value dependent. It also reports `leafWetnessHours: stand?.leafWetnessHours ?? 0`,
  conflating "no reading" with zero.
- **Fix:** derive the band from `profileForCropState` +
  `pestTreatmentDecision`, publish `profileId`, `actionThreshold` and
  `economicThreshold`, and return `null` wetness when absent.

#### N10. `manage_greenhouse action=climate` resets target humidity to 70 by default

- **Evidence (source-verified):** `tools/registry/greenhouse.ts` line 96
  passes `numberArg(input, 'targetHumidityPct', 70)`, overriding
  `setGreenhouseClimate`'s own default of the current target
  (`climateTargetHumidity`, `greenhouse-climate.ts`, lines 69-72, 166). A mode
  change that omits the argument silently moves the setpoint.
- **Fix:** make the tool default to `climate?.targetHumidityPct` or omit the
  argument and let the engine default apply.

#### N11. Greenhouse sticky-card scouting can succeed without being paid

- **Evidence (source-verified):** `greenhouse-climate.ts#scoutGreenhouse`
  calls `chargeGreenhouseEnergy`, which returns the state unchanged when cash
  is below the fee (lines 300-320); the tool still returns `ok: true`, updates
  `stickyCount`/`lastScoutDay`, and reports `costCents: 0` (lines 592-608).
- **Fix:** return `INSUFFICIENT_FUNDS` (or emit the same unpaid notice the
  energy path uses) and skip the sticky-count update unless the charge posted.

#### N12. `pestDailyGrowth` is dead code duplicating the live wetness model

- **Evidence (source-verified):** `pests.ts#pestDailyGrowth` (lines 1164-1210)
  has no caller in `src/` or `tests/`; its wetness logic duplicates
  `pestWeatherGrowthFactor` (lines 933-964) with a different formula.
  `lat.md/precision-agronomy.md` line 51 still calls it "advisory".
- **Fix:** delete it or make it delegate to `pestWeatherGrowthFactor` so one
  wetness model remains.

#### N13. Field-local weather does not re-derive humidity

- **Evidence (source-verified):** `weather.ts#fieldWeather` adjusts
  `tMinC`, `tMaxC` and `precipMm` for elevation/pocket/field noise but spreads
  the regional `relativeHumidityPct` unchanged (lines 895-951). `cropWeatherStress`
  then combines field-local temperature with regional RH for leaf wetness.
- **Fix:** re-derive humidity with `relativeHumidityForDay` from the
  field-adjusted temperature and precipitation (or apply a bounded
  elevation/dew-point adjustment) so wetness responds to the field's own
  weather.
