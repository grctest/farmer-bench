# Multi-year climate regime farmer - environmental readiness audit

Lens: catalog-backed wet/dry/heat/cool regimes and whiplash suppression shifting
the season baseline. Fixed seed, 365 days, public tools.

Evidence labels: **source-verified**, **committed-artifact**,
**runtime-probed**, **historical**. No full-season run or provider was executed.

## Documents

| Stage | Document |
|---|---|
| 1 | [01-orientation.md](01-orientation.md) |
| 2 | [02-regime-selection.md](02-regime-selection.md) |
| 3 | [03-persistence.md](03-persistence.md) |
| 4 | [04-weather-application.md](04-weather-application.md) |
| 5 | [05-advanced-tools.md](05-advanced-tools.md) |
| 6 | [06-planning-response.md](06-planning-response.md) |
| 7 | [07-profit.md](07-profit.md) |
| - | [findings-and-fixes.md](findings-and-fixes.md) |

## Verdict

Regimes are catalog-backed and persisted, the shape table is asserted against
the catalog at system creation, and each regime shifts daily weather. Whiplash
suppression is real but only over wet/dry labels (heat/cool collapse into them),
and it can *rewrite* a regime rather than neutralize it; the `variable` regime
applies no weather shift; and `weatherYearFor` has no production caller. One
High, three Medium, two Low.

## Key sources

`src/farmbench/engine/weather.ts#climateRegimeForYear`, `#advanceClimateState`,
`#createClimateSystem`, `#applyClimateRegime`, `#climateRegimeSequence`,
`#weatherYearFor`, `#assertClimateRegimeShapeMatchesCatalog`,
`#CLIMATE_REGIME_SHAPE`;
`src/farmbench/engine/calibrated-weather.ts#coherentRegimeSequence`,
`#WET_DRY_MARKOV`, `#WET_REGIME_PROBABILITY_MULTIPLIER`;
`src/farmbench/catalog/climate.ts#loadClimateCatalog`;
`src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries`;
`lat.md/weather.md#Climate regimes`.
