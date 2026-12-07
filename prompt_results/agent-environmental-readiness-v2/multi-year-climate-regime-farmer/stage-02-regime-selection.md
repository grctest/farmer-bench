# Stage 2 - Regime selection

Is the year's regime drawn from a catalog and a coherent sequence rather than a
random one-off label?

## What works

- `climateRegimeForYear` draws on the `weather` stream and walks the catalog's
  `annual_probability` bands (`src/farmbench/engine/weather.ts:973-1014`), so
  the regime set is genuinely catalog-backed (`catalog/data/climate/regimes.json`
  through `src/farmbench/catalog/climate.ts:9-37`).
- `climateRegimeSequence` maps each year to wet/normal/dry and runs
  `coherentRegimeSequence` before mapping back, so selections are suppressed
  against whiplash (`weather.ts:1033-1056`).
- `assertClimateRegimeShapeMatchesCatalog` pins code fallbacks to the catalog
  and is called from `createClimateSystem` (`weather.ts:1108-1128`,
  `:1269-1272`).

## What is broken or missing

- The `variable` catalog band reuses the same `draw` to choose a concrete kind
  (`weather.ts:988-1002`). That correlates the concrete pick with the band
  draw instead of using an independent stream, so the distribution of concrete
  kinds is not the intended uniform one.
- When `variable` is disabled it returns `neutral` before the band loop
  finishes, so the remaining bands are never reached for that draw; the
  effective probabilities of later regimes shift with the flag.

## Fix

- Draw a second uniform (for example coordinate `climate-variable`) to pick
  the concrete kind.
- Preserve the band ordering by resolving `variable` to `neutral` *after* the
  loop rather than returning early.
