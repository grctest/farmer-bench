# Stage 2 — Regime selection (multi-year-climate-regime farmer)

**Stage question:** is the year's regime drawn from a catalog and a coherent sequence rather than a random one-off label?

Verdict: **Partially functional.** The draw is genuinely catalog-backed in `standard` runs, but the shipped catalog cannot produce `cool`, and the named coherent-sequence helper is not on the live path.

## What works

- `loadClimateCatalog()` parses and validates `src/farmbench/catalog/data/climate/regimes.json` (`src/farmbench/catalog/climate.ts#loadClimateCatalog:9`, `#parseClimateCatalog:16`).
- `catalogSystemOptions` now passes `climateCatalog` in **both** rulesets (`src/farmbench/engine/systems.ts#catalogSystemOptions:69-112`, specifically `:84-86` and `:97-99`), so standard runs—not just `realism_v1`—use catalog probabilities, duration bands and multipliers. `createStandardSystems` forwards it to `createClimateSystem` (`systems.ts:161`).
- `climateRegimeForYear(seed, yearIndex, catalog)` draws one uniform on the isolated `weather` stream (`uniform(seed,'weather',yearIndex,'climate-regime',0)`, `weather.ts#climateRegimeForYear:716-740`) and walks cumulative `annual_probability`, mapping `variable` to neutral (`:730`).
- `climateRegimeStateForYear` (`weather.ts:831-883`) resolves the matching `ClimateRegimeDefinition`, pulls `min_years`/`max_years`, precipitation/temperature/season-shift multipliers from the catalog (`:845-851`) with a code fallback, and derives severity and duration from seeded draws. This is a real state mutation persisted as `state.climate.regime`.

## What is broken / missing

1. **`cool` is unreachable (High).** `regimes.json` gives `climate-cool` `annual_probability: 0`; the cumulative walk in `climateRegimeForYear:726-733` therefore never selects it. `heat` is reachable only for draws in `[0.72,0.80)`; `wet` `[0.62,0.72)`; `drought` `[0.50,0.62)`; the remaining 0.20 falls through to neutral, making neutral effectively 0.70. The persona's "wet/dry/heat/cool" tree is missing one whole branch.
2. **`coherentRegimeSequence` is dead (Medium).** `weather.ts#climateRegimeSequence:759-779` calls `coherentRegimeSequence` (`calibrated-weather.ts:111-127`), but `climateRegimeSequence` has no production caller (only its definition/export). The *behavior* is live through `isWhiplashSequence` in `advanceClimateState:912-924`, so this is dead code rather than a broken mechanic—but the named helper in the prompt is not exercised.
3. **No probability-coverage validation (Medium).** `parseClimateCatalog` (`catalog/climate.ts:16-36`) checks only duplicate ids and duration ordering; a zero-probability regime or a sum ≠ 1 passes `catalog check`.

## How to fix

- Give `climate-cool` a non-zero `annual_probability` with sourced multipliers/provenance in `regimes.json` and renormalize all probabilities to sum to 1.
- Add a coverage assertion in `parseClimateCatalog`: all `ClimateRegimeKind` values present and `|Σ annual_probability − 1| < ε`.
- Either wire `climateRegimeSequence` into `get_climate`'s outlook (see Stage 1) or mark it deprecated and move the coherence assertion onto `isWhiplashSequence` directly.

Cross-refs: [[lat.md/catalog-domains#Registers and realism data]], [[lat.md/weather#Climate regimes]], [[lat.md/simulation#Determinism]].
