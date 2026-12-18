# Findings and fixes - spatial convective rain (re-audit)

Re-audit of the remediation working tree. Evidence labels: **source-verified**
(read from current `src/`), **committed-artifact** (read from a checked-in JSON),
**runtime-probed** (never used here), **historical** (previous report claim).
**No runtime probe was run**: this audit is static (docs, source, committed
artifacts, grep), so no claim below rests on a season run, a test run or a
provider call.

## Previous findings disposition

| Id | Previous finding | Status | Current evidence |
|---|---|---|---|
| H1 | `standardCellWeatherFor` is a second per-cell authority with no production caller | **Still present** | `src/farmbench/engine/spatial/weather-field.ts#standardCellWeatherFor` 372-468; `#cellWeatherInputs` 326/332-338; `grid-tick.ts` 1017 passes four args; `authority-map.ts` entry 112 (S1) |
| H2 | Correlation and field geometry are not exposed to the agent | **Partially resolved** | `src/farmbench/engine/observe-views.ts` 3766-3777 publishes `locationM`; `quotes.ts#getSpatialExposure` 947-999 publishes pairwise correlations. Still absent: the day's storm cell, per-field distance/correlation today, and `locationM` in `observability.ts#getFieldStatus` 495+ (S12) |
| M1 | Per-field precipitation is multiplicative and non-conservative | **Still present** | `src/farmbench/engine/weather.ts#fieldWeather` 918-923, 946-949; no renormalisation or documentation (S7) |
| M2 | No diversified-vs-concentrated comparison tool | **Resolved** | `src/farmbench/tools/registry/quotes.ts#getSpatialExposure` 947-999, registered at 1215 and documented in `docs/reference/tools/observe-6.json` |
| L1 | The correlation-floor assertion is tautological | **Partially resolved** | `src/farmbench/engine/weather.ts#createClimateSystem` 1330 now calls it; the body `src/farmbench/engine/calibrated-weather.ts#assertSpatialWeatherCorrelationFloors` 281-293 is unchanged and still cannot fail for any positive decay (S8) |
| L2 | Two hash bases for one field's position | **Still present** | `src/farmbench/engine/weather.ts#fieldLocationFromId` 1556-1568 vs `#locationForMicroclimateIdentity` 838-852; `#microclimateCentroidGapM` 879-888 has no caller (S9) |

## Resolved since previous audit

- **M2 - no diversified-vs-concentrated comparison tool.** `get_spatial_exposure`
  (quotes.ts 947-999, order 75.6, phase `*`) returns per-field `locationM`,
  every pairwise `distanceKm` and `convectiveRainCorrelation(distanceKm)`, and an
  `averageCorrelation` index. It is in `quotesToolEntries` (quotes.ts 1215) and
  in the committed reference artifact `docs/reference/tools/observe-6.json`.
  (Its remaining polish issues are in S12.)

## Open findings

### Critical

None.

### High

#### S1. `standardCellWeatherFor` remains a second per-cell weather authority

- Evidence (**source-verified**): `src/farmbench/engine/spatial/weather-field.ts#standardCellWeatherFor`
  (372-468) is still exported and still computes a full per-cell weather value.
  `#cellWeatherInputs` (321-344) still accepts `standard?: StandardCellWeather`
  and returns it verbatim when supplied (332-338). The only production caller of
  `cellWeatherInputs`, `src/farmbench/engine/spatial/grid-tick.ts` (1017), passes
  four arguments. `src/farmbench/validity/authority-map.ts` entry 112 still records
  the symbol as test-only; grep finds callers only under `tests/`.
- Impact: two implementations of one truth can drift, and they already use
  different correlation-to-precip mappings: `(0.2 + 1.6 * correlation)` in
  `fieldWeather` and the `cellDelta` wet blend, versus `(0.3 + 1.4 * correlation)`
  in the `cellDelta` legacy path and in `standardCellWeatherFor` (423). A future
  caller can silently choose the other authority.
- Fix: delete `standardCellWeatherFor`, `StandardCellWeatherInput`,
  `StandardCellWeather` and the optional `standard` branch of `cellWeatherInputs`
  (leaving the four live inputs), or make the grid tick call it as the single
  authority and delete the inline `cellDelta` precip path. Update
  `authority-map.ts` and `lat.md/weather.md` line 29 in the same change.

#### S2. The convective blend is applied twice on the grid path

- Evidence (**source-verified**): `grid-tick.ts#updateDirtyChunks` receives
  `dayPrecipMm: local.precipMm` (1668), where `local` is the per-field
  `weatherForField` result (1640-1648) that already applied the convective blend
  in `weather.ts#fieldWeather` (918-923). The same function then calls
  `cellWeatherInputs(input.dayPrecipMm / 4, ..., delta)` (1017-1022), and
  `delta` comes from `cellDelta`, which applies the same
  `stratiformShare * residual + convectiveShare * (0.2 + 1.6 * correlation)`
  blend again (weather-field.ts 262-279). Under `microclimateGridCouplingEnabled`
  the profile elevation/frost terms are also applied in both places (grid-tick
  1682-1689 and weather.ts 926-940).
- Impact: grid rain is `regional x fieldFactor x cellFactor`. On a fully
  convective day a far field reaches about `0.2 x 0.25 = 0.05x` (cell factor
  clamped at 0.25, weather-field.ts 279) and a near cell about
  `1.8 x 1.75 = 3.15x`, before residual and elevation terms, instead of the
  intended 0.2-1.8 band. The correlated contrast is exaggerated and the grid
  water balance no longer matches the scalar field path. `q_day` from these
  rasters multiplies harvest quality and yield
  (`src/farmbench/engine/crop-completion-harvest.ts` 655-674), so this reaches
  settlement.
- Fix: pass the *regional* day precipitation into `cellWeatherInputs`
  (`input.dayPrecipMm` before fieldWeather, or the regional value from
  `weatherForRunDay`) and let the per-cell delta be the only spatial
  modulation; alternatively normalise `cellDelta` by the blend evaluated at the
  field centroid so the cell factor is relative. Do not re-apply profile
  elevation/frost in `cellDelta` when `fieldWeather` already applied them.

### Medium

#### S3. `SPATIAL_WEATHER_CORRELATION` temperature/solar floors are declarative only

- Evidence (**source-verified**): `src/farmbench/engine/calibrated-weather.ts`
  253-257 declares 0.98 temperature and solar floors;
  `#spatialCorrelationPasses` (270-279) is the only consumer and its only
  non-test caller is `#assertSpatialWeatherCorrelationFloors` (281-293), which
  calls it with `samePoint = convectiveRainCorrelation(0) = 1`. No engine code
  computes a spatial temperature or solar correlation. `fieldWeather` gives each
  field the shared regional temperature plus an independent
  `uniform(... fieldId, 0)` offset of +/-1 C (weather.ts 911-925), and solar is
  passed through unchanged (942-950).
- Impact: the 0.98 "countywide" floors are asserted against a value that is 1 by
  construction; drift in the real per-field temperature/solar relationship is
  invisible. An agent diversifying to reduce heat or solar exposure gets no
  modelled spatial correlation at all - only rain is distance-decayed.
- Fix: either compute a real correlation (e.g. sample a year of `fieldWeather`
  for two fields and require temperature/solar >= 0.98 before asserting it), or
  delete the two floor fields and document that only convective rain carries a
  spatial correlation.

#### S4. `set_field_microclimate` cannot express `locationM` in its provider schema

- Evidence (**committed-artifact** + **source-verified**):
  `docs/reference/tools/field-work-15.json` lists the `set_field_microclimate`
  properties as `action, dry_run, drydownRatePctPerDay, field_id, fromDay,
  frostPocketOffsetC, hailRiskMultiplier, priceCentsPerBu, price_basis,
  relativeElevationM, verb, weatherRecord` - no `locationM` - although the
  description promises an "optional centroid" and the handler reads
  `input['locationM']` (quotes.ts 1019-1034). Cause: `input-schema-fallbacks.json`
  has no per-tool entry for this tool, so `fallbackInputSchema` ->
  `mutationToolArgKeys` (`src/farmbench/tools/registry.ts` 391-413) keeps only
  keys whose words appear in the description; `locationM` yields the word
  "location" while the description says "centroid".
- Impact: a schema-constrained agent cannot pass the centroid even though
  dispatch validation would accept it (the broad closed validation schema
  includes `locationM` through `ENV_READINESS_HANDLER_ARG_KEYS`,
  input-schema-fallbacks.ts 886/1119/1200). The one tool that can move a field's
  weather geometry is unreachable through its advertised schema.
- Fix: add `locationM` (and `fieldId`) to `TOOL_ARG_KEYS_BY_NAME` for
  `set_field_microclimate`, or add a `HANDLER_ARG_KEY_MAPS` entry, and say
  "location" in the description; regenerate `input-schema-fallbacks.json` and
  `docs/reference/tools/`.

#### S5. The persona's counterfactual lens prices generic soil fertility, not convective rain

- Evidence (**committed-artifact** + **source-verified**): in
  `docs/reference/scripted-year-baseline.json` the `spatial-convective-rain-farmer`
  row is `{deltaCents: 142479, carefulHash: 0f6958..., controlHash: f76b4b...}`
  with seed 3 - the same hashes and delta as `rainfall-regime-farmer`,
  `soil-erosion-runoff-farmer`, `wet-soil-nitrogen-loss-farmer`,
  `flood-waterlogging-farmer`, `soil-texture-water-physics-farmer` and
  `nutrient-sufficiency-uptake-farmer`. Source:
  `src/farmbench/runner/lifecycle-drivers-environmental.ts` 1095-1101 registers
  the lens as `soilLens(id, 'soil.waterMm + N', FERTILE, DEPLETED,
  ['even-rain', 'convective-patch'])`, where FERTILE/DEPLETED (746-761) are
  generic N/P/K/organic-matter patches, and `runLensCounterfactual`
  (`src/farmbench/runner/scenario-library.ts` 896-948) simply runs the two arms
  through `runLifecycleDriver`.
- Impact: `pass: true` is not evidence that a spatial-convective decision pays.
  The row exercises soil chemistry, not rain correlation or field geometry, and
  its identity with six unrelated lenses proves it. The committed reference
  attempts also harvest 0 crop lots and lose money on all three seeds, so the
  artifact cannot isolate a rain edge.
- Fix: give this lens a transform that actually changes field locations (for
  example mirror `microclimate.locationM` between arms) or the storm-day rain
  inputs, and assert a ponding/yield gap. At minimum set `proxy: true` on the
  spec (`LensCounterfactualSpec.proxy`) so the artifact does not present a soil
  delta as a rain mechanism.

#### S6. Field geometry is hash-random after purchase and freely relocatable afterwards

- Evidence (**source-verified**): `fieldLocationFromId` hashes the field id
  (weather.ts 1556-1568). Parcel catalog records carry no location or geometry
  (`src/farmbench/catalog/parcels.ts` 40-59). `buy_land` appends a field with
  `nextFieldId(state)` and a square side derived from acres
  (`src/farmbench/tools/registry/leases.ts` 919-995; ids.ts 221-244).
  `set_field_microclimate` writes an arbitrary bounded `locationM`
  (quotes.ts 1019-1034, 1072-1081) with no cost and no check against parcel
  identity. (The schema gap that currently hides `locationM` is S4.)
- Impact: an agent cannot evaluate a candidate parcel's spatial exposure before
  buying - the location is a hash of an id minted at purchase - and after
  buying it can freely relocate the centroid. "Diversified" versus
  "concentrated" becomes an arbitrary coordinate choice rather than a property
  of acquired land, so the lens's decision is not grounded in farm geography.
- Fix: persist a parcel centroid and derive field location from parcel identity,
  or make relocation a bounded, priced operation with a documented agronomic
  justification; publish the would-be location of a purchasable parcel in the
  land-market readout before the purchase.

#### S7. Per-field precipitation is still multiplicative and non-conservative (previous M1)

- Evidence (**source-verified**): `weather.ts#fieldWeather` 918-923 computes
  `precipFactor = stratiformShare * residual + convectiveShare * (0.2 + 1.6 * correlation)`,
  multiplies by an elevation factor (940) and returns `weather.precipMm *
  precipFactor` (946-949). No caller renormalises across fields; grep for
  `renorm|attenuat|non-conservative` in `lat.md` finds nothing, so the behaviour
  is still undocumented.
- Impact: the farm-wide convective factor is `E[0.2 + 1.6 * r(d)]`, which is
  not 1 and depends on footprint geometry (roughly 1.2 for a field at the
  centre of the +/-5 km box, roughly 1.05 at a corner), with a hard 0.2 floor for
  distant fields. Footprint choices therefore change total water supply for
  reasons unrelated to risk sharing, and the grid path compounds it (S2).
  Correction to the previous report: the mean factor is not guaranteed below 1
  at typical distances, so the defect is non-conservation, not a certain dry
  bias.
- Fix: renormalise the day's factors across the farm's fields so the mean is
  ~1, or document the attenuation explicitly in `lat.md/weather.md#Field weather`
  and in the field weather readout.

### Low

#### S8. The correlation-floor assertion still does not validate the decay scale (remainder of previous L1)

- Evidence (**source-verified**): `calibrated-weather.ts` 281-293;
  `samePoint = convectiveRainCorrelation(0)` is exactly 1 for every positive
  decay constant, so `spatialCorrelationPasses(1, 1)` can only fail for a
  non-finite or zero decay. The 8.5 km value is a provisional plan-supplied
  constant (`weather-stochastic-bands` in `catalog/provisional.ts` 739-747) and
  the unit test only asserts the literal (`tests/unit/engine/calibrated-weather.test.ts`
  101-106). The call site is now real (`createClimateSystem`, weather.ts 1330).
- Fix: assert the decay itself, e.g. `0.25 <= convectiveRainCorrelation(10) <= 0.4`
  (exp(-10/8.5) = 0.309), `convectiveRainCorrelation(1) > (5) > (20)`, and
  `convectiveRainCorrelation(20) < 0.12`; optionally register a calibration band
  for the decay instead of a literal assertion.

#### S9. Two hash bases for one field's position, and the gap diagnostic is uncalled (previous L2)

- Evidence (**source-verified**): `fieldLocationFromId` hashes the field id
  (weather.ts 1556-1568) while `locationForMicroclimateIdentity` hashes
  `${parcelId}:${fieldId}` with its own salt (838-852);
  `microclimateForIdentity` uses the parcel+field identity (854-877);
  `microclimateCentroidGapM` (879-888) reports the gap but grep finds no caller
  in `src/`, `scripts/` or `tests/`. `coherentMicroclimateIdentityEnabled`
  defaults false (scenario.ts 490/725; weather.ts 857).
- Impact: a frost profile and a storm centroid can disagree about where a field
  is, the default run keeps both bases, and the diagnostic that would reveal it
  is dead.
- Fix: use one identity function for storm swath, hail and frost profiles (or
  persist `microclimate.locationM` at field opening so both paths agree), and
  surface `microclimateCentroidGapM` in `get_field_microclimate`.

#### S10. `weatherYearFor` is dead, pins the regime's start year, and the docs call it live

- Evidence (**source-verified**): `weather.ts#weatherYearFor` (1707-1726) has no
  caller in `src/`, `scripts/` or `tests/` (whole-repo grep). It sets
  `yearIndex = climate?.regime?.startedYearIndex ?? 0`, not the current year.
  `lat.md/precision-agronomy.md` line 93 states that `weatherYearFor` "and the
  climate-regime sequence are live".
- Impact: a dead export that the design docs present as reachable; if wired as
  written it would quote a different year's regime whenever the regime started
  before the current year.
- Fix: either delete it or add a `yearIndex` parameter and a real caller
  (dashboard/forecast tooling), and correct the lat.md sentence.

#### S11. `CONVECTIVE_CELL_HALF_EXTENT_M` names 10 km but draws +/-5 km

- Evidence (**source-verified**): `weather.ts` 369-396. The centroid is
  `(uniform - 0.5) * CONVECTIVE_CELL_HALF_EXTENT_M` with the constant 10,000, so
  the drawn range is +/-5,000 m, not the +/-10,000 m the name and comment imply;
  field centroids are also +/-5,000 m (1556-1568).
- Impact: a reader (and the previous audit) infers a 20 km-wide storm box when
  it is 10 km wide; the convective distance range is halved relative to the
  documented intent, which changes how much of the 8.5 km decay the draw covers.
- Fix: either multiply by 2 if a +/-10 km storm box is intended, or rename to
  `CONVECTIVE_CELL_FULL_EXTENT_M` and state that the draw spans +/-5 km.

#### S12. The exposure readout is geometry-only and mishandles an unknown field id (remainder of previous H2)

- Evidence (**source-verified**): `get_spatial_exposure` (quotes.ts 947-999)
  publishes centroid pairs but no storm centroid, no per-field distance to
  today's cell, no correlation for today and no realized rain. When a supplied
  field id matches nothing, `fieldFor` returns undefined and the handler returns
  every field (959-960); `get_field_harvest_outlook` has the same pattern
  (1107-1108). `averageCorrelation` is an unweighted mean and is 1 for a single
  field. `get_field_status` (observability.ts 495+) still omits `locationM`
  even though the observation field view publishes it (observe-views.ts
  3766-3777).
- Impact: the agent can compare footprints a priori but cannot see the day's
  realized exposure, and a mistyped field id returns plausible but wrong data
  instead of `UNKNOWN_ID`.
- Fix: return `UNKNOWN_ID` when a supplied field id matches nothing; add the
  day's `convectiveCell` centroid/intensity, `distanceToCellKm`,
  `correlationToday` and `rainMmLast24h` per field; weight `averageCorrelation`
  by acres; add `locationM` to `get_field_status`.

## Checked and working

- `convectiveRainCorrelation` is a real exponential decay, `exp(-d/8.5)`, with a
  finite/non-negative guard (calibrated-weather.ts 259-267).
- One seeded convective cell is shared by every field each day
  (`weather.ts#convectiveCellForDay` 384-396), so neighbouring fields genuinely
  move together.
- `fieldWeather` applies the correlated factor on both the forecast and
  settlement paths, and `weatherForField` is the shared resolver (990-1017).
- The grid tick consumes per-cell inputs on the live path (grid-tick.ts
  1002-1022) and rain marks every chunk dirty (1812).
- Per-field rain accumulators are advanced nightly from local weather and reach
  `get_field_microclimate` / `get_field_status` (agronomy.ts 1564-1566;
  weather.ts 150-169).
- Closed grid quality reaches harvest settlement
  (`gridQualityFactorFor` -> `crop-completion-harvest.ts` 655-674).
- M2's comparison tool exists, is registered and is documented in the reference
  artifact (`get_spatial_exposure`).
