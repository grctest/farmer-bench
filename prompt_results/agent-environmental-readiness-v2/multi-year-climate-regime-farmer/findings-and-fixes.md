# Findings and fixes - multi-year climate regime

Severity-ranked, source-verified unless labelled otherwise. No runtime probe.

## High

### H1. No multi-year regime outlook tool

- Evidence: `src/farmbench/engine/weather.ts#climateRegimeSequence` is a pure
  generator with whiplash suppression, but `get_climate` exposes only the
  current regime/history; no tool returns the next years. The prompt's caveat
  records "no planning tool exists".
- Impact: the persona's edge (anticipating a wet/dry/heat/cool baseline) cannot
  be exercised - the agent learns the regime only when the year starts.
- Fix: add a read-only `get_climate_outlook` action (advanced-systems or
  observe group) returning the next N years from `climateRegimeSequence` with
  the suppression applied and an `advisory-projection` basis.

## Medium

### M1. Whiplash suppression is blind to the temperature axis

- Evidence: `src/farmbench/engine/weather.ts#climateToWeatherRegime` maps
  `heat`/`drought` -> `dry` and `cool`/`wet` -> `wet` before
  `calibrated-weather.ts#coherentRegimeSequence`.
- Impact: heat->cool whiplash is treated as dry->wet (suppressed as a rain
  whiplash), while heat->drought is invisible; the temperature swing is not
  what the rule claims to suppress.
- Fix: suppress on the full 2-axis regime (wet/dry and warm/cool) or on the
  catalog regime tuple, not a collapsed label.

### M2. Suppression rewrites the regime identity

- Evidence: `weatherToClimateRegime` maps a suppressed label back to
  `drought`/`wet`/`neutral`, so a `heat` year can become `drought` and a `cool`
  year `wet` (weather.ts lines 1082-1095, 1098-1120).
- Fix: keep the original regime and only substitute `neutral` when suppressed,
  recording the original in the climate history.

### M3. The `variable` regime applies no weather shift

- Evidence: `applyClimateRegime`'s switch handles drought/wet/heat/cool/neutral
  only; `CLIMATE_REGIME_SHAPE` has no `variable` entry and the catalog assertion
  skips it (`assertClimateRegimeShapeMatchesCatalog` line 54, `continue`).
- Impact: an enabled variable year (4% catalog band) behaves as neutral.
- Fix: add a `variable` shape and switch case (documented as neutral-by-design
  with a note, or a mixed shift), so the label is not silently empty.

## Low

### L1. `weatherYearFor` has no production caller

- Evidence: grep finds only its definition in `weather.ts`; `weatherYear` is
  used by tests.
- Fix: use it in forecast/dashboard tooling or delete it.

### L2. Regime overlay compounds with monthly-normal scaling without a clamp

- Evidence: `dailyWeather` scales the Gamma mean to the month normal, then
  `applyClimateRegime` multiplies precip by up to 1.45.
- Fix: clamp the combined factor or re-anchor the season total after the regime
  shift.

## Checked and working

- Regimes are catalog-backed and drawn per seeded year, including year zero.
- The persisted climate state advances at the year boundary through one system.
- Each regime shifts daily weather, wet-day probability and GDD season shift.
- The shape table is asserted against the catalog at system creation.
- Whiplash suppression really prevents dry-wet-dry label flips.
