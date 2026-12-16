# Stage 2 - Regime selection

## What works (source-verified)

- `climateRegimeForYear(seed, yearIndex, catalog, variableRegimeEnabled)` draws
  `uniform(seed,'weather',yearIndex,'climate-regime',0)` and resolves it against the
  catalog's cumulative probabilities, so the regime is catalog-backed and
  seeded per year. Year zero draws a real regime (not a forced neutral).
- The `variable` band is opt-in (`variableRegimeEnabled`, alias
  `enableVariableRegime`), ORed by the climate system option; disabled it
  resolves to `neutral`.
- `assertClimateRegimeShapeMatchesCatalog(catalog)` is called when the climate
  system is built (`createClimateSystem` line 1332), so a shape-table drift
  fails closed (resolved).

## Gaps for an agent

- The catalog probabilities are not published to the agent (only the definition through `get_climate`), so it cannot compute a next-year probability itself (Low).
- `variable` is a catalog entry but has no shape-table fallback entry; the assertion skips it, and applying it does nothing (see stage 4) (Medium).

## Verdict

**Functional**: catalog-backed, seeded, persisted.
