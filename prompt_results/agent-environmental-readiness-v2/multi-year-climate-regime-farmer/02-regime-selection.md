# Stage 2 - Regime selection

**Contract:** is the year's regime drawn from a catalog and a coherent sequence rather than a
random one-off label?

**Result:** yes for catalog backing and determinism. Each year draws one regime from the catalog on the `weather` stream, with an opt-in variable band and a separate variant draw. The catalog probabilities sum to 0.90 and the loader does not check it, so the realized neutral share is ~0.60 rather than the published 0.50. No runtime probe was run.

## Source chain

- `climateRegimeForYear` (`src/farmbench/engine/weather.ts:978-1049`):
  - `draw = uniform(seed, 'weather', yearIndex, 'climate-regime', 0)` (`weather.ts:987`);
  - cumulative banding over `catalog.regimes` with each probability clamped to 0..1
    (`weather.ts:988-1023`);
  - the `variable` band resolves to `neutral` unless `variableRegimeEnabled`, otherwise picks a
    concrete drought/wet/heat/cool kind from an independent `'climate-variant'` draw
    (`weather.ts:991-1020`);
  - a final fallthrough returns `neutral` (`weather.ts:1025`);
  - with no catalog a fixed table applies (drought < 0.12 < wet < 0.24 < heat < 0.34 < cool < 0.45,
    else neutral) (`weather.ts:1027-1033`).
- `climateRegimeStateForYear` (`weather.ts:1162-1216`) turns the kind into a persisted record: shape
  from the catalog row (or `CLIMATE_REGIME_SHAPE`), a duration draw in `[minYears, maxYears]`
  (`weather.ts:1186-1198`) and a severity draw 0.6..1.0 (`weather.ts:1199-1204`).
- Catalog: `loadClimateCatalog` (`src/farmbench/catalog/climate.ts:11-19`) parses
  `src/farmbench/catalog/data/climate/regimes.json` through `parseClimateCatalog`
  (`catalog/climate.ts:22-46`), which validates the schema, duplicate ids and `max_years >=
  min_years` - but not the probability sum.
- Variable opt-in: `variableRegimeEnabledFor` (`src/farmbench/engine/run-config.ts`), ORed with the
  system option at `weather.ts:1302-1307`.

## What works

- The draw is catalog-backed and deterministic per seed/year, and the persisted record carries the
  catalog's amount/temperature/season-shift values (`weather.ts:1176-1200`).
- The variable band no longer correlates its pick with band selection (the comment records the old
  bug at `weather.ts:1000-1008`).
- Durations, severity and shape are persisted, so a regime is a state record, not a label recomputed
  from the day.
- `assertClimateRegimeShapeMatchesCatalog` fails closed if the catalog shape drifts from the
  compiled table (`weather.ts:1139-1169`).

## What is broken or missing

1. **C-04 - probabilities sum to 0.90.** The six catalog values are 0.50 + 0.12 + 0.10 + 0.08 +
   0.06 + 0.04 = 0.90. The cumulative loop silently treats the 0.10 remainder as neutral
   (`weather.ts:988-1025`), so neutral is realized ~0.60 (plus the 0.04 variable band when
   disabled = ~0.64), every other regime is diluted, and a catalog typo (0.5 -> 5.0 or a dropped
   row) would load without error.
2. **The fallthrough is an implicit neutral.** Even with a correct catalog, the last band's tail
   resolves to neutral rather than the last catalog regime (`weather.ts:1025`).
3. **No agent-facing probability.** The tool surface never publishes the annual probabilities or
   the realized share, so an agent cannot tell that neutral is over-weighted.
4. **Silent clamping.** Probabilities outside 0..1 are clamped rather than rejected
   (`weather.ts:991`), which hides catalog errors.

## Fix

- In `parseClimateCatalog`, assert `abs(sum - 1) <= 1e-9` (or normalize explicitly and record it) and reject probabilities outside 0..1.
- In `climateRegimeForYear`, make the fallthrough the last catalog regime, and document the variable band's resolution.
- Publish the annual probability table in `get_climate`/the outlook.

## Regression scenarios

- **Positive:** realized regime frequencies over many year indices match the catalog bands within sampling error; a catalog summing to 0.95 throws at load.
- **Negative:** the shipped catalog loads, and a seed whose year-0 draw falls inside an unchanged early band keeps its regime; no RNG coordinate changes.
