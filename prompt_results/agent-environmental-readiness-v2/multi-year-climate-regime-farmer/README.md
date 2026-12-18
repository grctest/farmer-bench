# Multi-year climate regime farmer - environmental readiness audit (re-audit)

Lens: catalog-backed wet/dry/heat/cool regimes and whiplash suppression shifting
the season baseline. Fixed seed, 365-day season, public tool surface.

Evidence labels: **source-verified**, **committed-artifact**,
**runtime-probed**, **historical**. No runtime probe was run in this re-audit:
it is a static pass over `lat.md`, `README.md`, `src/` and committed reference
artifacts (no season run, no test suite, no long simulation). Every entry below
is therefore **source-verified** or **committed-artifact**, and no claim is
backed by runtime output.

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

Regimes are genuinely catalog-backed, seeded, persisted and consequential for
one season: the persisted regime shifts temperature, precipitation amount,
wet-day frequency, solar/wind and GDD thermal time, and the catalog shape table
is asserted when the climate system is built. That part of the tech tree works.

The multi-year half does not reach a scored run. A default season is exactly
365 days, a regime lasts at least one year, and `clock.yearIndex` rolls only
after day 365 - so the regime never turns over while the agent can act.
Whiplash suppression and cross-year persistence are implemented but unexercised,
and daily weather draws ignore the year, so even a longer run replays identical
weather within one regime. On top of that the only multi-day forecast tool is
regime-blind while settlement is regime-aware, and there is no outlook or
regime-aware planning tool at all. Whiplash is still wet/dry-only, the catalog
probabilities sum to 0.90, the two regime appliers disagree, and the persona's
committed counterfactual is a crop-yield patch that never touches climate.

Open: **3 High, 8 Medium, 8 Low**. Previous report: H1, M1, L1 and L2 are still
present; M2 and M3 are partially resolved (live path improved, helpers not).

## Key sources

`src/farmbench/engine/weather.ts#climateRegimeForYear`, `#advanceClimateState`,
`#createClimateSystem`, `#applyClimateRegime`, `#applyClimateRegimeState`,
`#climateRegimeSequence`, `#weatherYearFor`, `#weatherYear`,
`#assertClimateRegimeShapeMatchesCatalog`, `#REGIME_SOLAR_WIND`;
`src/farmbench/engine/calibrated-weather.ts#isWhiplashSequence`,
`#coherentRegimeSequence`, `#WET_DRY_MARKOV`, `#WET_REGIME_PROBABILITY_MULTIPLIER`;
`src/farmbench/catalog/climate.ts#loadClimateCatalog`,
`src/farmbench/catalog/data/climate/regimes.json`;
`src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries`
(`get_climate`); `src/farmbench/tools/registry/observe.ts` (`get_weather_forecast`);
`src/farmbench/engine/observe-views.ts#projectWeatherView`;
`lat.md/weather.md#Climate regimes`.
