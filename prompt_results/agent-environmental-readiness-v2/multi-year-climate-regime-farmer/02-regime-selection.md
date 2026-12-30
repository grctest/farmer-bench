# 02 — Regime selection

**Scope.** Is the year's regime drawn from a catalog and a coherent sequence
rather than a random one-off label?

## What works

- The regime set is genuinely catalog-backed.
  `src/farmbench/catalog/climate.ts#loadClimateCatalog` reads and validates
  `src/farmbench/catalog/data/climate/regimes.json` (six regimes: neutral 0.50,
  drought 0.12, wet 0.10, heat 0.08, cool 0.06, variable 0.04). The catalog is
  assembled at `src/farmbench/catalog/loader.ts` (`loadClimateCatalog()`).
- `src/farmbench/engine/weather.ts#climateRegimeForYear` is a deterministic
  seeded draw on the isolated `'weather'` stream keyed by `(seed, yearIndex)`,
  walking the catalog's cumulative `annual_probability`. A separate
  `climate-variant` draw selects the concrete kind when the `variable` band is
  enabled via `variableRegimeEnabled`/`enableVariableRegime`
  (`src/farmbench/engine/run-config.ts#variableRegimeEnabledFor`), otherwise
  `variable` resolves to `neutral`.
- Shape drift is guarded: `createClimateSystem` calls
  `src/farmbench/engine/weather.ts#assertClimateRegimeShapeMatchesCatalog`,
  which compares the code's `CLIMATE_REGIME_SHAPE` to the catalog's duration
  and multiplier fields and throws on drift.
- The draw is reproducible and varies by seed. Runtime probe (catalog-loaded):
  `seed=1` year 0 neutral; `seed=2` year 0 drought; `seed=6` year 0 wet;
  `seed=7` year 0 heat. `climateRegimeSequence('1', 8, catalog)` gives
  `neutral,neutral,neutral,drought,neutral,cool,neutral,neutral`;
  `seed=2` gives `drought,neutral,wet,wet,cool,heat,neutral,neutral`.
- The persisted record carries the catalog definition's shape
  (`climateRegimeStateForYear` copies `min/max_years`,
  `precipitation_multiplier`, `temperature_delta_c`,
  `growing_season_shift_days`) and draws a duration within
  `[min_years, max_years]` (`climate-duration`) plus a severity (`0.6–1.0`).

## What is broken or missing

**F-06 (Medium) — declared probabilities sum to 0.90, not 1.0.** The loop in
`climateRegimeForYear` returns `neutral` for any draw above the cumulative
0.90, so 10% of years are silently reassigned to neutral on top of neutral's
declared 0.50 band; with `variable` also resolving to neutral by default the
effective neutral share is ~0.64. A 5,000-seed year-0 probe gave
`neutral 0.632, drought 0.131, wet 0.103, heat 0.074, cool 0.061`. Nothing
validates the sum in `parseClimateCatalog`.

**F-04 (Medium) — the climate-aware year helper is dead.** `weatherYearFor`
(`src/farmbench/engine/weather.ts`, 1 occurrence in `src/`) has no production
caller; the full-year helper actually used by the calibration report and the
weather tests is `weatherYear(seed)`, which loops `dailyWeather(seed, day)`
and is entirely regime-blind.

**F-08 (Low) — the sequence helper is not the authority.** `climateRegimeSequence`
has one occurrence in `src/` (its declaration; tests call it). The live
multi-year behaviour is produced by `advanceClimateState` on persisted state,
which applies multi-year durations; the sequence helper draws each year
independently and ignores durations, so the two can disagree (e.g. the
whiplash probe seed produced `wet,drought,…` from the helper but a persisted
`drought` held for several years). The helper also collapses `heat`→`dry` and
`cool`→`wet` through `climateToWeatherRegime` before applying
`coherentRegimeSequence`, so heat/cool are not distinguishable in the
whiplash test.

**Persistence is a per-year draw, not a true Markov chain.** `climateRegimeForYear`
draws independently for each `yearIndex`; the only year-to-year coherence is
the duration band and whiplash check in `advanceClimateState`. Wet/dry
persistence at the *year* scale is therefore duration-based, not a transition
matrix. (Daily wet/dry persistence is a separate Markov chain in
`src/farmbench/engine/calibrated-weather.ts#WET_DRY_MARKOV` driven through
`wetProbability`.)

## How to fix

1. In `loadClimateCatalog`/`parseClimateCatalog`, normalize
   `annual_probability` to sum to 1 (or validate `sum ≈ 1` and throw);
   alternatively document the residual explicitly and add the residual to the
   neutral band in the catalog.
2. Route calibration/reference and any year-sweep caller through
   `weatherYearFor(seed, state.climate, catalog)`; delete the regime-blind
   `weatherYear` or mark it explicitly test-only.
3. Make `climateRegimeSequence` either the single shared multi-year authority
   (compute the whole sequence from the catalog, then advance persisted state
   from it) or rename it to a test helper and pin `advanceClimateState`'s
   sequence in its place.
4. Keep heat/cool distinct through the whiplash classifier if the design
   intends heat-only or cool-only regimes to be treated separately.

Evidence: `source-verified` + `runtime-probed`
