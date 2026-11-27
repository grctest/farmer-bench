# Stage 2 — Regime selection

**Question:** is the year's regime drawn from a catalog and a coherent sequence rather than a random one-off label?

## Source-verified mechanics

- `src/farmbench/catalog/climate.ts#loadClimateCatalog` (:9-13) reads `catalog/data/climate/regimes.json`, validates via `ClimateCatalogSchema` and rejects duplicate ids / inverted year bands (`parseClimateCatalog`, :16-36).
- Catalog bands: neutral 0.50, drought 0.12, wet 0.10, heat 0.08, cool 0.06, variable 0.04, with per-kind multiplier/delta/shift fields (`regimes.json:1-95`).
- `climateRegimeForYear(seed, yearIndex, catalog?)` (`src/farmbench/engine/weather.ts:837-861`) draws `uniform(seed, 'weather', yearIndex, 'climate-regime', 0)` and walks the catalog's cumulative probabilities; `variable` resolves to `neutral`. Without a catalog it uses the fallback bands 0.12/0.12/0.10/0.11/neutral at :856-860.
- `climateRegimeStateForYear` (:953-1004) combines the kind with a seeded duration draw (`min_years..max_years`), a seeded severity (0.6–1.0), and the catalog shape; the persisted record id is `CLIMATE-<yearIndex>`.
- `createClimateSystem(catalog, options)` (`weather.ts:1065-1101`) is the single catalog-aware authority; `lat.md/weather#Climate regimes` notes agronomy consumes the persisted regime rather than resolving a second one.

## Gaps / broken

- **Fallback/catalog drift:** `CLIMATE_REGIME_SHAPE` (`weather.ts:903-950`) gives cool `precipitationMultiplier: 1.1` and `growingSeasonShiftDays: -4`, while the shipped catalog's cool row has `0.95` and `-5` (`regimes.json:64-77`). A seedless/catalog-less call therefore models a materially different cool year.
- `WET_DRY_MARKOV` interpretation is explicitly provisional (`calibrated-weather.ts:132-138`): the source's wet/dry convention is unconfirmed, so the transition pairs could invert.

**Verdict:** genuinely catalog-backed and seeded; fallback divergence is a calibration finding. **Runtime-probed: none.**
