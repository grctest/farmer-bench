# Findings and fixes - field microclimate (re-audit)

Static re-audit of the remediated tree. Evidence is **source-verified** unless
labelled **committed-artifact** or **historical**. No runtime probe was run: no
test suite, check chain or 365-day season.

## Previous audit findings - status

| Id | Status | Current evidence |
|---|---|---|
| M1 - live paths resolve weather without the field profile | **Still present** | See M1 below: `crop-completion.ts` 667-675, `observe-alerts.ts` 2115-2131/2144-2154, `greenhouse-climate.ts` 237/267/290/468, and more. |
| M2 - grid's default cell weather ignores the profile | **Partially resolved** | The grid base is now profile-aware (`grid-tick.ts` 1641-1648), but the per-cell delta is not, the opt-in coupling double-applies the profile (1682-1689 + `weather-field.ts` 242-245), and `standardCellWeatherFor` is still uncalled. See M2 below. |
| M3 - no per-field harvest-timing comparison | **Resolved** | `get_field_harvest_outlook` (`quotes.ts` 1095-1162) is registered in `quotesToolEntries` (1217) and projects 7-day per-field moisture from `weatherForField` plus the profile rate. The zoned-input gap is a new finding (M6). |
| L1 - unprofiled fields silently default to 0.4 %/day drydown | **Partially resolved** | In current code `harvest-moisture.ts` line 195 is the hay estimator's fixed rate, not a grain default; grain settlement falls to the calibrated rate. The same class remains in the outlook tool (`quotes.ts` 1137, 0.6) and hay ignores the profile. See L1 below. |
| L2 - applied frost offset not shown beside the profile | **Partially resolved** | `weatherOutlook.settled.tMinC` now publishes the field-adjusted minimum (`observe-views.ts` 3779-3827), but `appliedFrostOffsetC`, the elevation share and the protected buffer are still absent. See L2 below. |

## Resolved since previous audit

- **M3 (per-field harvest-timing comparison).** `get_field_harvest_outlook`
  (`src/farmbench/tools/registry/quotes.ts` 1095-1162) resolves each field's
  profile, builds a rolling 7-day `weatherForField` window and runs
  `estimateCalibratedHarvestMoisturePct`. It is registered at
  `quotesToolEntries` line 1217.
- Part of **L2**: the field-settled `tMinC`/`tMaxC`/`precipMm` are now in the
  `weatherOutlook` block (`observe-views.ts` 3803-3825).

## Open findings

### High

#### H1. The agent can rewrite its own microclimate for free

- Evidence: `src/farmbench/tools/registry/quotes.ts#setFieldMicroclimate`
  (1001-1093) writes `relativeElevationM` (+-50), `frostPocketOffsetC` (+-3),
  `drydownRatePctPerDay` (0-10), `hailRiskMultiplier` (0-3) and `locationM`
  (+-5,000 m) straight into `field.microclimate` (1074-1081). It posts no
  ledger entry, books no work order or owner hours, requires no survey or
  evidence, and is available in phases M/A/E (1007). It is registered in
  `quotesToolEntries` (1216). The description says "Bounded and priced from the
  engine profile helper" (1009), but nothing is priced.
- Impact: the lens assumes the profile is exogenous ("reads each field's
  frost-pocket offset..." per the prompt persona). An agent can set frost +3 C,
  hail 0 and drydown 10 on every field before harvest, removing frost, hail and
  moisture dockage at will. This is a benchmark-integrity hole, not a farming
  trade-off.
- Fix: remove `set_field_microclimate` from the scored tool surface, or require
  a paid, state-derived action that cannot move the value arbitrarily (e.g. a
  soil/climate survey work order that measures and reveals the profile with
  noise, bounded by the persisted value and priced through the ledger). Never
  accept caller frost/hail multipliers as authoritative. Correct the
  description, and add a test that a score-relevant profile cannot be written
  by a tool call.

#### H2. The frost-escape projection has the frost-pocket sign inverted

- Evidence: `src/farmbench/engine/phenology.ts#frostEscapeProjectionFor`
  (127-162), line 154: `const frostDay = input.frostDay - pocket;`. The
  profile convention is negative = colder (`weather.ts` 746-748; catalog
  `low-frost-pocket` -2.6 at 779-786). The caller
  `src/farmbench/tools/registry/observability.ts` 892-905 passes
  `frostPocketOffsetForProfile(...)` unchanged. A -2.6 C pocket therefore
  shifts the frost day *later* by ~3 days and increases `frostEscapeMarginDays`,
  reporting *less* frost risk for the coldest field. The test
  `tests/unit/entity-readiness/crops-corn-early.test.ts` 419-431 locks the
  inversion by passing `frostPocketOffsetC: 2` as a "pocket".
- Impact: `frostRisk` and `frostEscapeMarginDays` in `get_field_status` are
  backwards for exactly the fields this lens is about; an agent may leave a
  frost-pocket field standing because it is told it has the longest margin.
- Fix: shift frost earlier for a colder pocket, e.g.
  `const frostDay = input.frostDay + pocket;` (or convert the temperature
  offset into days through the season GDD rate), flip the test to a negative
  pocket and assert the margin shrinks, and feed the run's seeded first-frost
  day rather than the constant.

#### H3. The harvest booking frost gate ignores the field microclimate

- Evidence: `src/farmbench/tools/registry-work-order-harvest.ts` lines 519-531
  (whole field) and 860-872 (zones) read
  `dailyWeather(context.seed, state.clock.day).tMinC`;
  `forwardHarvestForecastMinC` (208-228) calls
  `forecastWeatherWithConfidence` without field options. Only
  `frostBufferC(field)` - a protected-structure buffer
  (`src/farmbench/engine/protected-cultivation.ts` 93-97) - enters the gate.
  `forecastMinC` is declared on `harvest_field`
  (`src/farmbench/tools/registry/field-work.ts` 663-664, description 651) but
  no harvest code reads it and it is not echoed in `ignoredArgs`.
- Impact: a frost-pocket field can be booked through a frost night with no
  `FROST_RISK` warning (or a ridge field is warned unnecessarily), and the
  settled `frostQualityRisk` is based on the wrong temperature. The zoned test
  `tests/unit/runner/zone-tools.test.ts` 492-505 passes `forecastMinC: -2` and
  expects `FROST_RISK`, but that argument cannot be the cause because it is
  ignored.
- Fix: resolve `weatherForField` with `fieldWeatherProfileForField(field)` for
  the gate's `tMinC` (and pass the profile through `forwardHarvestForecastMinC`),
  or honour a caller `forecastMinC` only after bracketing it against seeded
  field weather and echoing it. Add a test where the regional minimum is above
  the hardiness threshold but the pocket field's is below it and `FROST_RISK`
  is returned.

#### H4. Microclimate is neutral at opening and never seeded for acquired fields

- Evidence: `src/farmbench/engine/scenario.ts` 722-726 is the only field
  creation that calls `microclimateForIdentity`, and it applies to F-001 only;
  `tests/unit/microclimate-tails.test.ts` line 48 pins F-001 to the neutral
  `benchmark-loam` entry (frost 0, hail 1, drydown 0). New fields created by
  land-auction wins (`src/farmbench/tools/registry/land-auctions.ts#fieldForParcel`
  44-69, appended at 540 and 635) carry no `microclimate` at all, so
  `fieldWeatherProfileForField` returns neutral defaults for them.
- Impact: in a normal run there is no per-field microclimate variation to read
  or exploit unless the agent writes it itself (H1). The "different fields under
  the same sky" premise has no environmental source in year one.
- Fix: assign `microclimateForIdentity(field.id, field.parcelId)` whenever a
  field is created (opening, lease, auction, any future creation path) and
  choose the opening assignment so the first fields span at least one
  non-neutral dimension. Add an invariant that every persisted field has a
  finite profile and a test that two opening fields differ in at least one of
  frost/hail/drydown.

### Medium

#### M1. Live paths still resolve field weather without the profile (previously M1)

- Evidence: `src/farmbench/engine/crop-completion.ts` 667-675 builds the
  harvest-moisture weather series with `weatherForRunDay` only;
  `src/farmbench/engine/observe-alerts.ts` 2115-2131 (`forecastBandDay`) and
  `src/farmbench/engine/observe-views.ts` 3740-3752 pass `fieldId` but no
  `profile`; pest forecast (`observe-alerts.ts` 2144-2154); greenhouse climate
  (`greenhouse-climate.ts` 237, 267, 290, 468); `water-operations.ts` 284, 490,
  588; zoned harvest weather (`crop-zone-commit.ts` 377, 415). The design doc
  `lat.md/environmental-systems.md` ("Weather, physics and reachability")
  claims `weatherForField` is the single basis for forecasts and settlement.
- Impact: the same field can have a frost pocket in settlement and none in the
  harvest-moisture trajectory, a forecast band or a pest alert.
- Fix: route every field-scoped read through `weatherForField` with
  `fieldWeatherProfileForField` (or pass a resolved profile into
  `forecastBandDay`/`estimateHarvestMoisture`), and either fix or reword the
  single-basis doc claim. Add a test that the pocket appears in both the
  forecast band and settlement for one field.

#### M2. Grid cell weather: base is profile-aware, the delta is not, and the opt-in coupling double-applies (previously M2)

- Evidence: `src/farmbench/engine/spatial/grid-tick.ts` 1641-1648 passes
  `weatherForField(... profile)` as the day base; 1682-1689 forwards
  `relativeElevationM`/`frostPocketOffsetC`/`hailRiskMultiplier`/`locationM`
  only when `microclimateGridCouplingEnabled`; 923-939 puts them in
  `cellDeltaOptions`; 1002-1022 calls `cellDelta` then `cellWeatherInputs`
  without `standard`. `src/farmbench/engine/spatial/weather-field.ts` 242-245
  adds `boundedProfileTempDeltaC(...)` to every cell, and 340-343 adds it to the
  already field-adjusted `dayTMinC`/`dayTMaxC` - so a pocket is applied twice,
  and to `tMaxC` as well (which `fieldWeather` never does). The flag has no
  tool or CLI surface (`run-config.ts` 352-356).
  `standardCellWeatherFor` (372-468) has no production caller
  (`authority-map.ts` entry 112), and the `standard` branch of
  `cellWeatherInputs` is unreachable.
- Impact: with coupling on, the grid's thermal quality is colder/warmer than
  the scalar settlement for the same field; with coupling off (the default) the
  per-cell variation ignores the profile. Two configurations disagree with
  settlement in opposite directions.
- Fix: feed regional (pre-profile) weather into the cell layer when the profile
  delta is applied there, or stop passing profile options and keep the
  field-adjusted base as the only profile application. Apply the pocket to
  `tMinC` only. Delete `standardCellWeatherFor` and the `standard` parameter,
  or wire it as the single cell authority. Expose the coupling flag through run
  config/tooling if it is meant to be reachable.

#### M4. Two independent hail swath models

- Evidence: scalar path `src/farmbench/engine/weather.ts#hailSwathIntensity`
  (1576-1625) + `#hailDamageForField` (1628-1637) called from
  `src/farmbench/engine/agronomy.ts` 1774-1804, with the 0.3 background share
  (`HAIL_BACKGROUND_INTENSITY_SHARE`, 1798-1802) that ignores
  `hailRiskMultiplier`. Grid path
  `src/farmbench/engine/spatial/weather-field.ts#hailSwathForDay` (147-193)
  applied as `(1 - 0.5 * hailSwath01)` to physical quality in
  `src/farmbench/engine/spatial/grid-tick.ts` 940-947 and 1156-1158, with a
  different seeded geometry, peak and no background share.
- Impact: the same field/day can be hit by one model and missed by the other;
  a field with `hailRiskMultiplier: 0` still takes scalar background damage;
  the agent has no pre-event read of either swath.
- Fix: make one hail authority. Either have the grid consume
  `hailSwathIntensity` with the resolved profile location, or have agronomy
  consume `hailSwathForDay`; share the background share and apply the
  multiplier consistently. Optionally expose the projected swath in
  `get_field_microclimate`.

#### M5. Microclimate and aeration constants are unregistered

- Evidence: `MICROCLIMATE_CATALOG` (`weather.ts` 768-814),
  `FROST_POCKET_OFFSET_LIMIT_C` (816), the 0.01 C/m elevation lapse and +-50 m
  clamp (`frostPocketOffsetForProfile` 830-833, `fieldWeather` 932-940), and
  `aerationEquilibriumMoisturePct` (`drying.ts` 1190-1206, marked "Provisional")
  have no `SOURCE_REGISTER` row. A grep of
  `src/farmbench/catalog/source-register.ts` and `src/farmbench/catalog/data`
  finds no microclimate/aeration constant; `realism-hail-swath-geometry` covers
  only the grid swath magnitudes.
- Impact: the constants that create the entire field differentiation (and the
  stored-grain equilibrium) carry no evidence status, so the agent and the
  scorer cannot tell calibrated from hand-picked values.
- Fix: register each constant in `SOURCE_REGISTER` (internal model,
  confidence low, tolerance) and publish `evidenceStatus` in
  `get_field_microclimate`/`get_field_harvest_outlook`. Tie the aeration
  equilibrium to a named equilibrium-moisture model or mark it explicitly
  provisional in the tool output.

#### M6. `get_field_harvest_outlook` ignores zone stands and uses hardcoded fallbacks

- Evidence: `src/farmbench/tools/registry/quotes.ts` 1110-1111 reads
  `candidate.cropStand`; zoned planting creates only zone stands
  (`registry-work-order-planting.ts#createZonedPlantingWorkOrder`, 1800+), so on
  the shipped zoned layout the stand is undefined. Lines 1132-1146 then use
  `cropId: 'corn'`, `maturityMoisturePct: 30`, `rewetPctPerMm: 0.4`,
  `baseTemperatureC: 10`, a 0.6 rate when the profile rate is zero, and an
  all-undefined humidity series. The description (1103-1104) says "engine
  calibrated drydown estimate".
- Impact: the tool that resolves M3 reports a generic corn projection for the
  main layout and a parallel estimate that can disagree with settled moisture.
- Fix: roll up each zone's stand (crop id, planting/maturity ordinal) and use
  the catalog handling profile's maturity moisture/rewet plus the generated
  humidity series, calling the same `estimateHarvestMoisture` helper settlement
  uses. Return `predictedMoisturePct: null` when no stand exists, and label
  every default.

#### M7. `DEFAULT_FROST_DAY` is used in two different units

- Evidence: `src/farmbench/engine/crop-zones.ts` line 191 defines 290; it is
  compared directly with run days in `remainingSeasonGdd`/`canReplantZone`
  (945-978) and `replantZone` (1064-1069). `src/farmbench/tools/registry/observability.ts`
  line 895 converts it with `runDayFromJanDayOfYear` as a Jan-based day.
  Run day 290 is mid-December; Jan day 290 is 17 October (run day 231).
- Impact: the replant-window gate uses a frost date ~59 days later than the
  published frost-escape read, so late replants are accepted that the status
  page says are past frost.
- Fix: pick one unit (Jan-based is the agronomically plausible one), convert at
  the boundary, and add a test asserting both consumers report the same frost
  day.

#### M8. Pumpkin frost alert reads a fixed `'farmbench'` seed

- Evidence: `src/farmbench/engine/observe-alerts.ts` 1567-1571 call
  `dailyWeatherForDay('farmbench', day)` (alias of `dailyWeather`) to count the
  14-night frost history, instead of the run seed available at the call site
  (`observe-views.ts` 5078 passes `options.seed` to `pestForecastAlerts`) and
  without the field profile.
- Impact: the pumpkin frost fruit-injury alert is computed from an unrelated
  season; it can fire when the run has no frost and stay silent when it does.
- Fix: pass the seed (and field) into `environmentalReadinessAlerts`, use
  `weatherForField` with the resolved profile over the 14-day window, or use
  `state.runConfig?.weatherSeed`.

#### M9. The `weatherOutlook` enabling tool cannot reproduce the read

- Evidence: `src/farmbench/engine/observe-views.ts` line 3824 advertises
  `enablingTool: 'get_weather_forecast'` for a field-resolved outlook, but
  `src/farmbench/tools/registry/observe.ts` 497-622 `get_weather_forecast`
  reads only `days` and resolves regional weather - it accepts no field id.
  The spray verdict's `forecastBand` (observe-views.ts 3740-3752) omits the
  profile as well, unlike the outlook beside it (3790-3801).
- Impact: an agent told to "use `get_weather_forecast`" cannot recover the
  field-level band it just saw, and two forecasts in one observation disagree.
- Fix: point the hint at `get_field_microclimate`, or add `fieldId` support to
  `get_weather_forecast` that resolves `weatherForField` with the profile.
  Pass the profile in the 3740 `forecastBandDay` call.

### Low

#### L1. Drydown fallbacks are unlabelled (previously L1)

- Evidence: in current code `harvest-moisture.ts` line 195 is
  `estimateHayHarvestMoisturePct`'s fixed 0.4 rate, not a grain default. Grain
  settlement without a profile falls to the calibrated rate. Remaining:
  `get_field_harvest_outlook` uses 0.6 when the profile rate is 0
  (`quotes.ts` 1137), and hay never reads the profile override
  (`crop-completion.ts` 616-643).
- Impact: an agent cannot tell a measured rate from a fallback in hay or in the
  outlook.
- Fix: publish `drydownRateSource` (`profile`/`calibrated`/`fallback`) next to
  every rate, and either route hay through the profile or mark hay as
  profile-free.

#### L2. Applied frost offset still not published beside the profile (previously L2)

- Evidence: `observe-views.ts` 3766-3777 publishes the raw profile and
  3779-3827 publishes the settled `tMinC`; neither `appliedFrostOffsetC`, the
  elevation share, nor `frostBufferC` appears, and `get_field_microclimate`
  (`observability.ts` 2410-2442) does not publish the regional `tMinC` to
  compare against (only `regionalPrecipMm`, 2428).
- Impact: the agent must re-derive the offset (with its clamps) to know what the profile is doing.
- Fix: add `appliedFrostOffsetC`, `elevationTempDeltaC` and
  `protectedBufferC` to the microclimate readout, plus the regional temperature
  it was applied to.

#### L3. Dead or duplicate microclimate helpers

- Evidence: `src/farmbench/engine/weather.ts#microclimateCentroidGapM`
  (879-888) has no caller; `src/farmbench/engine/water-operations.ts#frostHarvestGateForField`
  (810-842) has no caller despite `lat.md/weather.md` ("Field weather") saying
  water operations delegates gating through it; `src/farmbench/engine/crop-zones.ts#microclimateForField`
  (1731-1740) is a third resolver that returns only `locationM` and is listed
  in `scripts/unused-exports-baseline.json`.
- Impact: three near-authorities suggest functionality that is not wired, and
  they disagree on defaults.
- Fix: delete them or make `frostHarvestGateForField` the single harvest gate
  used by the harvest tools, `microclimateForField` an alias of
  `fieldWeatherProfileForField`, and `microclimateCentroidGapM` part of the
  published readout. Update `lat.md/weather.md`.

#### L4. Small surface and documentation mismatches

- Evidence:
  - `get_field_microclimate`, `set_field_microclimate` and
    `get_field_harvest_outlook` are absent from `lat.md/tool-catalog.md` and
    `lat.md/tool-domains.md`;
  - `get_field_microclimate`'s description promises "versus the regional
    signal" but publishes only `regionalPrecipMm` (`observability.ts` 2419-2428);
  - `FieldObservation.microclimate` (`observe.ts` 1232-1237) omits `explicit`,
    which `observe-views.ts` 3770-3776 emits;
  - `fieldWeather` does not clamp the frost pocket (`weather.ts` 935-939) while
    `frostPocketOffsetForProfile` does (824-829);
  - `set_field_microclimate` documents a centroid argument, but `locationM` is
    dropped from the provider-facing schema by
    `mutationToolArgKeys` (`registry.ts` 392-413) because the description says
    "centroid", not "location";
  - `ENV_TOOL_NAME_ALIASES` maps `set_field_layout` to `set_field_microclimate`
    but `get_field_layout` (present in the generated fallback table) has no
    registered tool or alias.
- Impact: the agent-facing surface and the docs disagree about what exists.
- Fix: document the three tools, publish both regional temperature and
  precipitation, add `explicit` to the type, clamp the pocket in `fieldWeather`,
  rename the documented centroid argument to `locationM` (or accept
  `centroidM`), and either register `get_field_layout` or drop the aliases.

## Re-verified working

- `fieldWeather` applies elevation (+-1.5 C), frost pocket and the
  precipitation factor (`weather.ts` 895-951).
- The agronomy frost-kill floor keeps the field pocket instead of a global floor
  (`agronomy-field-weather.ts` 132-152; pinned by
  `tests/unit/microclimate-tails.test.ts`).
- Hail risk multiplies scalar swath damage (`agronomy.ts` 1789-1804).
- Drydown rate reaches whole-field, zoned and explain harvest moisture
  (`crop-completion-harvest.ts` 743-762, `crop-zone-commit.ts` 324-343,
  `observe-views.ts` 2989-3025).
- `get_field_microclimate` and `set_field_microclimate` are registered
  (`observability.ts` 2915, `quotes.ts` 1216), as is `get_field_harvest_outlook`
  (1217).
