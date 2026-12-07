# Verification - 19 multi-year-climate-regime

## Fixed evidence setup

- Seed: 1 (prompt example)
- Ruleset: current
- Opening scenario: "standard diversified farm"
- Horizon: 365 days
- Runtime: **not re-probed** (no dispatcher probe authorised; no bash used)

## What was verified (source-verified)

- Catalog-backed selection: `weather.ts:973-1014`; catalog loader
  `catalog/climate.ts:9-37`.
- Persisted regime shape and duration: `weather.ts:1130-1186`.
- Yearly advance and history: `weather.ts:1193-1251`.
- Sequence + whiplash: `weather.ts:1033-1056`,
  `calibrated-weather.ts:95-128`.
- Catalog shape assertion: `weather.ts:1108-1128`, called `:1269-1272`.
- Regime application: `weather.ts:1871-1925`, `:1309-1354`, resolver
  `:1946-1990`.
- Growing-season shift into thermal time: `agronomy.ts:1330`.
- Tool exposure: `advanced-systems.ts:2359-2390`.
- `weatherYearFor` has no caller (grep across `src/farmbench`).

## What could not be verified

- The realized profit delta between regime-aware and regime-blind planning
  (needs a seeded dispatcher run over multiple years).
- The exact concrete-kind distribution of the `variable` band (would need
  sampling many seeds).

## Queries used (grep tool, not rg CLI)

- `climateRegimeForYear|advanceClimateState|weatherYear|applyClimateRegime|climateRegimeSequence|weatherYearFor|assertClimateRegimeShapeMatchesCatalog|createClimateSystem`
- `coherentRegimeSequence|WET_DRY_MARKOV|WET_REGIME_PROBABILITY_MULTIPLIER`
- `loadClimateCatalog`
- `get_climate`
- `precipitationMultiplier|growingSeasonShiftDays|regime.severity`

## Evidence-class summary

| Class | Count |
|---|---|
| source-verified | all material claims |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 |
