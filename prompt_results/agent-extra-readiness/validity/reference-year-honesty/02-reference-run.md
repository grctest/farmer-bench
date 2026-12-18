# Stage 2 - Reference run

Question: does `scripts/reference-year.ts` from a committed seed produce a readable artifact
containing the fields Stage 1 listed?

## What the code does

`scripts/reference-year.ts` is a top-level-await script:

1. `scripts/reference-year-common.ts#computeReferenceAttempts` loops `REFERENCE_SEEDS`
   (`['1','2','3']`, `reference-year-common.ts` line 7), calls
   `runScriptedFarmYears(seed, years, 'dispatcher', undefined, { allFields: true })` and records the
   eight attempt fields (`reference-year-common.ts` lines 35-57). `referenceYears()` is hardcoded
   to `1` (`reference-year-common.ts` lines 17-19).
2. `runAllLensCounterfactuals()` runs two lifecycle-driver arms for each of the 120
   `COUNTERFACTUAL_LENSES`, after `selectLensCounterfactualSeed()` has replayed scripted years for
   seeds `2`, `3`, `1` to pick the first profitable one (`src/farmbench/runner/scenario-library.ts`
   lines 826-872). `publishLensCounterfactual` trims each result to lens/seed/metric/delta/hashes/
   pass/proxy (`scenario-library.ts` lines 966-986).
3. `runSalesMechanicScenario(scenario, '1')` runs twelve sales-mechanic scenarios
   (`scripts/reference-year.ts` lines 29-46).
4. It builds `mechanicBands` as fixed `0.5..3` terminal-NAV ratios, all labelled
   `provisional-interim` (lines 48-53), assembles the artifact and writes it with
   `writeFileSync` (lines 55-75).

Live caller chain: `scripts/reference-year.ts` (main) -> `computeReferenceAttempts` /
`runAllLensCounterfactuals` / `runSalesMechanicScenario` -> `runScriptedFarmYears` ->
`src/farmbench/runner/scripted.ts#runScriptedFarmYears` -> dispatcher session.

## What works

- The artifact is valid JSON and carries every attempt field: committed seeds `1`, `2`, `3` each
  with `outcome: "completed"`, opening NAV `35,110,638`, terminal NAVs `12,064,668 / 7,602,436 /
  18,512,657`, profits `−23,045,970 / −27,508,202 / −16,597,981`, `profitable: false`,
  `harvestedCropLots: 0` and distinct `finalHash` values
  (`docs/reference/scripted-year-baseline.json` lines 14-47).
- The run goes through the real dispatcher (`'dispatcher'`), so the script exercises the same public
  tool surface a model session uses.
- The 120 lens entries are complete, unique by lens id, all on seed `3`, all `pass: true`, with
  seven proxy lanes (`docs/reference/scripted-year-baseline.json#lensCounterfactuals`).

## What is broken or missing

### No harvest in the reference year, so lot counts are structurally zero

`src/farmbench/runner/scripted.ts#buildScriptedRunResult` counts only inventory lots whose product
is in `SCRIPTED_CROP_ROTATION = ['corn_early','soybean']` (`scripted.ts` lines 31, 391-395).
Harvest lots are recorded by `src/farmbench/runner/scripted-day-loop.ts#recordNewHarvestLots`
(lines 198-212) after the morning harvest call (lines 442-468, 474-478). The year loop tolerates a
year with no crop lot only when the stand was weather-killed or work stalled
(`scripted.ts` lines 565-624). The committed artifact records zero lots for all three seeds, and
the unit tests pin the same behaviour for one-year runs (`tests/unit/runner/scripted.test.ts`
line 17: `harvestedCropLots` is `0`) versus one lot in a two-year run (lines 73, 83). The docs'
statement that "the script dries and delivers its grain so crop lots settle"
(`validity-evidence.md#Baselines`) therefore does not describe the committed one-year reference:
no crop lot is minted, sold or dried in it.

### Generator metadata is stale or duplicated

- `ruleset: 'standard'` is written literally (`scripts/reference-year.ts` line 59), while the only
  live ruleset type is `RulesetId = 'realism_v1'`
  (`src/farmbench/engine/state/advanced-systems-state.ts` line 18).
- `days: 365` is a literal (line 60) while `years` comes from `referenceYears()`; if the year count
  changed, `days` would silently lie.
- The scenario constants `SCENARIO_SEED`, `SCENARIO_BAND_BASIS`, `SCENARIO_MIN_TERMINAL_NAV_RATIO`
  and `SCENARIO_MAX_TERMINAL_NAV_RATIO` are declared twice - in the generator
  (`scripts/reference-year.ts` lines 19-22) and in the checker (`scripts/check-reference-year.ts`
  lines 28-31). The checker therefore compares the artifact against its own copy, not against the
  generator's values.
- The artifact has no `generatedAt`, no canonical hash/seal and is written with non-atomic
  `writeFileSync` (line 72), contrary to the repository's atomic-write discipline
  (`lat.md/persistence-formats.md#Atomic writes`). An interrupted regeneration can truncate the
  committed baseline.

### No seed or year selection on the generator

`reference-year.ts` accepts no `--seed`/`--years`; regenerating even one attempt replays all three
scripted years, twelve scenarios and 120 lens pairs (plus up to three scripted years inside
`selectLensCounterfactualSeed`). That is the compute-heavy path the operator constraints exist for,
and it also means an operator cannot regenerate a single drifted seed in isolation.

## Findings opened in this stage

- `RYH-05` - harvested-lot count is zero on every committed seed; docs claim lots settle (Medium).
- `RYH-06` - mechanic-scenario NAV/profit fields are recorded but never compared; `mechanicBands`
  is never applied to the results (Medium).
- `RYH-12` - generator metadata drift, duplicated constants, non-atomic unsealed write (Low).

## Fix sketch

- Raise `referenceYears()` to `2` (or record lots from completed harvest work orders rather than
  inventory at morning end) so the reference actually mints a crop lot, then regenerate.
- Derive `ruleset`, `days` and `allFields` from the run/calendar instead of literals; share the
  scenario constants from one module; write the artifact through `writeFileAtomic` and stamp a
  `canonicalHash` of its payload.
- Add `--seed`/`--years` with an explicit partial-mode banner, mirroring the checker's flags.
