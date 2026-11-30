# Findings and fixes — multi-year climate regime farmer (renewed analysis, 2026-11-30 current-source trace)

Evidence: **[S]** source-verified, **[A]** committed-artifact. No live provider, full suite or `bun test` run; no source/test/lat.md edits. Scope: catalog-backed multi-year regimes and whiplash suppression.

## Current findings

### F1 — High [S] `weatherYearFor` has no production caller
`weatherYearFor` (`weather.ts:1478`) delegates to `weatherForRunDay` and is catalog/climate aware, but no production caller exists (`grep` finds only its definition). An agent planning from an advertised year-level API cannot reach the regime-conditioned series. **Fix:** use `weatherYearFor` in the climate planning/observation path or document `weatherForRunDay` as the sole authority. **Positive regression:** a caller requesting a full year under a wet regime gets wet-shifted daily weather. **Negative regression:** a neutral-regime year still reproduces the standard baseline.

### F2 — High [S] `climateRegimeSequence` has no production caller
`climateRegimeSequence` (`weather.ts:894-914`) is definition-only; `advanceClimateState` suppresses whiplash inline via `isWhiplashSequence`, so the named, testable sequence API can drift from live behavior. **Fix:** call `climateRegimeSequence` from `advanceClimateState` or extract a shared `suppressWhiplash(regime, history)` helper used by both. **Positive regression:** the live 5-year sequence matches `climateRegimeSequence(seed, 5)` exactly. **Negative regression:** a short history produces no whiplash triple in either path.

### F3 — Medium [S] No planning/regime-control tool on the public surface
`advancedSystemsToolEntries` (`tools/registry/advanced-systems.ts:2074-2099`) contains only read-only `get_climate`; no `get_climate_plan` exists in `src/` or `lat.md/`, and fallback schema advertises no `climate`/`regime` keyword. **Fix:** add a read-only `get_climate_plan` returning a crop/date sketch from `growing_season_shift_days` and `precipitation_multiplier` with `enablingTool: 'plant_field'`. **Positive regression:** a drought-regime year suggests a shorter-season crop or shifted date. **Negative regression:** a neutral year returns a neutral plan.

### F4 — Low [S] Stale tool description and provisional Markov wording
`get_climate` (`advanced-systems.ts:1956`) still claims an empty regime in "neutral year zero", while `weather.ts` draws a catalog-backed regime for year 0; `WET_DRY_MARKOV` (`calibrated-weather.ts:135`) still flags its pair convention provisional. **Fix:** rewrite the description and confirm the source convention. **Positive regression:** tool text matches the year-0 regime label. **Negative regression:** description still claims an empty regime when a label is present.

### F5 — Low [S][A] Catalog/fallback shape drift and proxy profit lens
`CLIMATE_REGIME_SHAPE.cool` (`weather.ts:957-961`) differs from `catalog/data/climate/regimes.json` `climate-cool`, so fallback paths disagree with catalog runs; the published lens (`lifecycle-drivers-environmental.ts:795-800`) is `cropLens(..., 170, 60, ...)` with fixed yields, not a regime-conditional paired run. **Fix:** load the catalog once in `createClimateSystem`, assert shape parity, and derive lens bounds from regime-aware vs regime-blind runs. **Positive regression:** a catalog shape assertion fails on an intentionally drifted fallback. **Negative regression:** a neutral-regime paired run returns equal NAV.

## Resolved since the prior audit

- **Former M6 — live season shift skipped:** RESOLVED. `quarterlyCropGdd` (`agronomy.ts:686-701,862-866`) forwards `growingSeasonShiftDays`; the shift-less `advanceStandDay*` helpers have no production callers. [S]
- **Former M3 — whiplash ignores heat/cool:** RESOLVED. `climateToWeatherRegime` (`weather.ts:917-918`) now maps `heat → dry` and `cool → wet`, so temperature regimes enter `isWhiplashSequence`. [S]
- **Former M5 (part) — catalog shape assertion unavailable:** RESOLVED. `assertClimateRegimeShapeMatchesCatalog` (`weather.ts`) is callable; residual fallback drift is F5. [S]
- **Verified-correct set holds:** `climateRegimeForYear`, `advanceClimateState`, `createClimateSystem`, `applyClimateRegime`, `coherentRegimeSequence`, `WET_DRY_MARKOV`, `loadClimateCatalog` exist at the stated names. [S]

## Verified working (not findings)

`createClimateSystem` loads the catalog; `applyClimateRegimeState`/`weatherForRunDay` shift precipitation, temperature and season length daily; `advanceClimateState` persists bounded regime history with whiplash suppression; `quarterlyCropGdd` carries the season shift. No runtime probe or artifact regeneration.
