# Stage 2 — Regime selection

The persona assumes each year's wet/dry/heat/cool label is drawn from a validated catalog and forms a coherent sequence. The selection primitives exist and are genuinely catalog-shaped, but in the default `standard` ruleset the catalog is never wired into the climate system, and the multi-year sequence helper is a bare per-year draw loop with no coherence — and no production caller.

## What works

- `climateRegimeForYear` (`src/farmbench/engine/weather.ts#climateRegimeForYear:402-426`) does a weighted cumulative draw over `catalog.regimes` using `uniform(seed, 'weather', yearIndex, 'climate-regime', 0)` (`:411-419`), mapping `kind === 'variable'` to neutral. Year 0 is explicitly neutral (`:410`), and a catalog-free fallback uses fixed thresholds (drought <0.12, wet <0.24, heat <0.34, cool <0.45, else neutral; `:422-426`).
- `loadClimateCatalog` (`src/farmbench/catalog/climate.ts#loadClimateCatalog:9-12`) reads `data/climate/regimes.json` through `Bun.file` and validates it with `ClimateCatalogSchema` (`catalog/schemas.ts:1078-1084`). `parseClimateCatalog:15-35` rejects duplicate regime ids and `max_years < min_years`. [[lat.md/catalog-domains#Schema and validation]]
- The shipped catalog (`src/farmbench/catalog/data/climate/regimes.json`) contains neutral (p=0.50, 1× precip), drought (0.12, 0.7×, +1.5 °C), wet (0.10, 1.35×, −0.5 °C), and heat (0.08, 0.9×, +2.5 °C) with 1–5 year duration bands.
- `ClimateCatalog` is loaded into the bundle by `loadCatalogBundle` (`src/farmbench/catalog/loader.ts#loadCatalogBundle`) and hashed for provenance ([[lat.md/catalog#Catalog bundle]]).

## What is broken or missing for an AI agent

- **F-02 — standard runs bypass the catalog entirely.** `catalogSystemOptions` (`src/farmbench/engine/systems.ts:63-85`) returns `{}` for every ruleset except `realism_v1` (comment: "Standard runs are comparability-frozen"), so `climateCatalog` is undefined; `endPhase` passes that through (`src/farmbench/engine/facade.ts:240-256`), and `createClimateSystem(options.climateCatalog)` (`systems.ts:144`) constructs the tick with no catalog. Consequently `climateRegimeStateForYear` (`weather.ts:496-547`) always takes the `definition === undefined` fallback branch and reads the hard-coded `CLIMATE_REGIME_SHAPE` table (`weather.ts:445-494`) instead of the catalog. The regime set in every leaderboard/standard run is **code-defined, not catalog-backed**, reversing the promise in [[lat.md/weather#Climate regimes]] and the persona's premise.
- **F-04 — the catalog is incomplete and uncalibrated.** Schema/state allow six kinds (`neutral|drought|wet|heat|cool|variable`, `catalog/schemas.ts#ClimateRegimeKindSchema:1051-1058`; `advanced-systems-state.ts:238`), but `regimes.json` ships only four — no `cool`, no `variable`. The four probabilities sum to **0.80**, so `draw >= 0.80` silently falls through to `return 'neutral'` (`weather.ts:420`), inflating neutral to 0.70. Every entry is `provenance: {source: "estimate", confidence: "low"}`. `parseClimateCatalog` (`:15-35`) does not check probability sum or kind coverage, so these gaps pass `catalog check` unnoticed.
- **F-03 — `climateRegimeSequence` is incoherent and unused.** `climateRegimeSequence` (`weather.ts:430-443`) just loops `out.push(climateRegimeForYear(seed, yearIndex, catalog))` for each year — independent draws, no `coherentRegimeSequence`, no `WET_DRY_MARKOV`, no persistence link. A tools-wide grep finds no production caller; the function is exported for callers/tests only. As written it can emit wet→dry→wet whiplash, exactly the sequence the persona expects to be suppressed.
- The `variable`-kind branch (`weather.ts:417`) is dead against the shipped data because no catalog entry uses `variable`.

## How to fix

1. Pass the climate catalog in standard runs (or introduce a dedicated climate scenario ruleset that does): have `catalogSystemOptions` (`systems.ts:63-85`) include `climateCatalog` for `standard` too, and add a comparability note/hash version bump since regime probabilities become part of scored physics.
2. Complete `regimes.json`: add `cool` and `variable` entries, require `sum(annual_probability) ≈ 1` in `parseClimateCatalog` (`catalog/climate.ts:15-35`), and replace `estimate`/`low` provenance with a sourced band or mark the regime set explicitly provisional in the tool result.
3. Make `climateRegimeSequence` (`weather.ts:430-443`) the single sequence generator, and route it through `coherentRegimeSequence` (`calibrated-weather.ts:85-95`) — see F-03 — so the sequence exposed to the agent matches what simulation will apply.

## Evidence

Source-verified: `weather.ts:402-443,445-494,496-547`; `systems.ts:63-85,144`; `facade.ts:240-256`; `catalog/climate.ts:9-35`; `catalog/schemas.ts:1051-1084`; `catalog/data/climate/regimes.json` (full file); `advanced-systems-state.ts:235-257`. Runtime `catalog check` probe blocked by environment EIO, see folder README.
