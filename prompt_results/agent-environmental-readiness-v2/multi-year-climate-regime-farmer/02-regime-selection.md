# Stage 2 - Regime selection

## What works (source-verified)

- `src/farmbench/engine/weather.ts#climateRegimeForYear` (approx. 1025-1079)
  draws `uniform(seed,'weather',yearIndex,'climate-regime',0)` and resolves it
  against the catalog's cumulative probabilities, so selection is seeded and
  catalog-backed. Year zero draws a real regime.
- `src/farmbench/catalog/climate.ts#loadClimateCatalog` loads the bundled
  `src/farmbench/catalog/data/climate/regimes.json` through the validated
  `ClimateCatalogSchema`; the catalog is assembled into the run bundle
  (`src/farmbench/catalog/loader.ts:282`) and reaches the climate system through
  `src/farmbench/engine/systems.ts#catalogSystemOptions` (approx. 98-100) and
  `#createStandardSystems` (line 156).
- The `variable` band is opt-in through
  `src/farmbench/engine/run-config.ts#variableRegimeEnabledFor` (approx.
  358-362), accepting `variableRegimeEnabled` or the legacy `enableVariableRegime`.
- `#assertClimateRegimeShapeMatchesCatalog` (approx. 1177-1197) is called at
  system creation (`#createClimateSystem`, line 1332), so catalog/shape drift
  fails closed in production.

## Gaps for an agent

- The catalog probabilities sum to 0.90 (.50 + .12 + .10 + .08 + .06 + .04),
  and `climateRegimeForYear` silently returns `neutral` for the residual 10%
  (approx. 1036-1072). Effective neutral is 60%, not the published 50%.
  `parseClimateCatalog` does not validate the sum (`catalog/climate.ts:16-36`).
- An enabled `variable` band does not produce a `variable` regime: it picks one
  of drought/wet/heat/cool uniformly with an independent draw (approx.
  1042-1066), so the catalog's `climate-variable` definition is never applied
  and the uniform pick ignores the concrete regimes' relative weights. With
  the band disabled it resolves to neutral. `lat.md/weather.md:68` still says
  it "resolves to neutral".

## Verdict

**Functional: catalog-backed, seeded, persisted - but mis-specified weights.**
