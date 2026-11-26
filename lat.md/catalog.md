# Catalogs and run configuration

Validated catalog bundles and explicit run config define what a run simulates and what it starts with.

Catalogs are data, not code: every domain table ships as versioned JSON with cross-reference checks and a single content hash. Run config selects rulesets and starting conditions without changing rules or scoring.

## Catalog bundle

One hashed bundle loads every domain table deterministically.

[[src/farmbench/catalog/loader.ts#loadCatalogBundle]] loads animals, crops, markets, finance, events, equipment, parcels, and all other domains into a [[src/farmbench/catalog/loader.ts#LoadedCatalogBundle]]. [[src/farmbench/catalog/loader.ts#buildCatalogBundle]] assembles the validated domain tables and [[src/farmbench/catalog/loader.ts#hashCatalogBundle]] computes their content hash. Bundle hashing pins the exact data every run started from, so catalog edits are visible in provenance and comparability checks. The farm lender is deliberately code-driven rather than catalog-driven: `get_lender_status` in [[src/farmbench/tools/registry/finance.ts#financeToolEntries]] reports `lenderIdentity.source='standalone_code_driven_lender'` with `namedCatalogProvider: null`, so the provisional lenders catalog is descriptive and no named catalog provider authors loan terms. [[src/farmbench/engine/lender.ts#lienSaleGuard]] keeps pledged collateral real by refusing a sale until a recorded lien release exists; its comment names `pledge_collateral` as the live writer of that pledge state.

## Run configuration

Explicit selections for ruleset, space, detail, difficulty, and observability shape each run.

[[src/farmbench/engine/run-config.ts#resolveRunConfig]] resolves the canonical config from catalog values, [[src/farmbench/engine/run-config.ts#applyRunConfigToState]] applies it to the opening farm, and [[src/farmbench/engine/facade.ts#createRun]] wires both into new runs. Difficulty changes capital and event frequency, observability changes fidelity, and spatial or livestock detail change resolution — none of them change rules or scoring semantics. [[src/farmbench/engine/run-config.ts#resolveSpatialConfig]] and [[src/farmbench/engine/run-config.ts#parseSpatialCellM]] fix grid geometry, [[src/farmbench/engine/run-config.ts#parseLivestockDetail]] selects herd resolution, and [[src/farmbench/engine/run-config.ts#startingCapitalCentsFor]] plus [[src/farmbench/engine/run-config.ts#shockFrequencyMultiplierFor]] apply difficulty.

## Catalog cache

Catalog loading reuses a validated bundle until the data files change.

[[src/farmbench/catalog/loader.ts#loadCatalogBundle]] fingerprints sorted catalog paths with mtimes and sizes, and [[src/farmbench/catalog/loader.ts#clearCatalogCache]] resets the process cache for tests. Passing `{ fresh: true }` bypasses the cache while preserving the same content hash.
