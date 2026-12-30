# Stage 4 — Noisy reading and sampling-condition uncertainty

## Contract from the docs

- `SOIL_TEST_ERROR_MODEL` is provisional (user-supplied calibration, no source
  URLs). `measureComposite` applies mean-preserving log-normal sampling/lab
  error for nutrients and additive normal error for pH; flagged conditions
  double the sampling uncertainty (`SOIL_TEST_CONDITION_UNCERTAINTY_MULTIPLIER`)
  and invalidate the affected analytes.
- `interpolateSoilTestIdw` builds a provisional 5×5 IDW raster for
  precision-grid tests; invalidated analytes must be excluded.

## Code path verified (live-caller chain)

- `createSoilTestRecord` → `measureComposite` / `applyNutrientError` /
  `meanPreservingLogNormal` (`src/farmbench/engine/soil-test.ts:726-820`).
- `interpolateSoilTestIdw` (`soil-test.ts:593`), live only from
  `get_soil_report` (`src/farmbench/tools/registry/observe.ts:1039`) when the
  test is available and `samplingMode === 'precision_grid'`.
- `assessSoilTestSamplingConditions` (`soil-test.ts:260`) populates warnings and
  `invalidatedAnalytes`; `soilTestNitrateCredit` (`soil-test.ts:490`) returns
  `null` when `all` or `nitrateNitrogenPpm` is invalidated.

## What works (seed 1 runtime + engine evidence)

`probes/probe-02-condition-noise.seed1.out`:

- Engine, same field/seed/day/id with only the condition block changed:
  - **clean**: uncertainty 1, no warnings, nitrate credit 67.8375 kg/ha,
    composite nitrate 39/28 ppm.
  - **recentFertilizer (days=3)** and **recentManure (days=1)**:
    uncertainty 2, warning `recent_fertilizer_or_manure` invalidating `all`,
    nitrate credit `null`, different composite values (43/27 ppm).
  - **waterlogged** (WFPS 0.95 supplied directly) and **heavyRain** (60 mm /
    7 d): uncertainty 2, warning invalidates `nitrateNitrogenPpm`, nitrate
    credit `null`.
- Dispatcher at seed 1, same day 2 for both sessions:
  - clean session: `uncertaintyMultiplier: 1`, no warnings,
    nitrate 29/26 ppm.
  - session after a completed fertilizer work order (state-derived
    `daysSinceFertilizerApplication: 0`): `uncertaintyMultiplier: 2`, warning
    `recent_fertilizer_or_manure`, `invalidatedAnalytes: ['all']`, and visibly
    different readings (29/27 ppm nitrate, pH 5.8 vs 6.2, K 133 vs 118).
  - `sameSeedSameDayReadingsDiffer: true`.
- Precision-grid: pending response returned `prescriptionsPending: true` with
  no zones/rates; after availability the report exposed a 25-point 5×5 IDW
  raster (`firstPoint` at 0,0; `lastPoint` at 200,809) that matched
  `interpolateSoilTestIdw` byte-for-byte (`matchesDirectEngine: true`).
- Invalidated analytes are excluded from raster computation
  (`get_soil_report` passes `invalidatedAnalytes` as `excludedAnalytes`).

## What is broken or missing

### A. State-derived `waterlogging` invalidation is unreachable (Low/Medium)

`soilTestSamplingConditions` derives
`waterContentFraction = soil.waterMm / 1000` and
`saturationFraction = soil.saturation`
(`src/farmbench/tools/registry/field-work-advisory.ts:360-365`). But
`soil.waterMm` is invariant-bounded to `fieldCapacityMm`
(`src/farmbench/engine/soil.ts:257-258`), and for seed 1's loam field
`fieldCapacityMm = 200`, `saturation = 0.4`. The maximum possible WFPS is
`200 / 1000 / 0.4 = 0.5`, below the `0.9` threshold in
`assessSoilTestSamplingConditions` (`soil-test.ts:286`). Thus the
`waterlogging` branch can only be triggered by direct engine callers that pass
a synthetic `waterFilledPoreSpace`, never through the live `soil_test` tool.
`probe-02...out` records `waterFilledPoreSpaceMax: 0.5`,
`waterloggingReachableAtSeed1: false`.

**Fix:** either (a) compute WFPS against actual saturation capacity
(`soil.waterMm` vs `soil.saturation * 1000` has the same cap; so instead
normalize the water term to field capacity, e.g. `waterMm / fieldCapacityMm * 0.5`,
and lower the threshold to a reachable band), or (b) allow a transient
saturated state above field capacity (e.g. after heavy rain/irrigation), or
(c) expose an explicit `samplingConditions` override through a paid soil
sampling tool rather than ignoring it. Whichever is chosen, add a live-path
test that reaches the waterlogging branch from `soil_test`.

### B. `recent_heavy_rain` invalidation is unreachable at seed 1 (Low)

`probe-02...out` and a year scan show the maximum 7-day precipitation at
seed 1 is 23.8 mm, versus the `> 50 mm` gate
(`soil-test.ts:299`). It is reachable on other seeds (e.g. seed 2 max 7-day
116.9 mm, seed 5 103.5 mm, seed 42 178.2 mm), so this is a seed-1 coverage
gap rather than a completely dead branch. The prompt's fixed seed 1 therefore
cannot exercise the rain-invalidation path.

**Fix:** no code change required if seed coverage is intentional; document
that seed 1 is a low-rain year for this gate, or lower the threshold to a
value reachable under seed 1 (e.g. 25 mm) if the gate is meant to be
exercised every year.

### C. Conditions cannot be varied with `scout_field_visit` (Low)

See [01-sampling.md](01-sampling.md). Soil-test sampling conditions are
state-derived and unaffected by scouting; the only live levers are completed
fertilizer/manure applications, soil water, and weather.

## Fixes summary

- Make the waterlogging branch reachable through the live state path, or
  remove the dead threshold and document it as not modeled.
- Add a seed-1 live-path test that produces a condition warning and asserts the
  reading changes and the nitrate credit is nulled.
