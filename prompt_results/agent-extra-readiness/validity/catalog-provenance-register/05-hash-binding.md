# Stage 5 — Hash binding

## Documented intent

`lat.md/provenance-integrity.md#Canonical hashing` says canonical JSON + SHA-256 binds a catalog bundle's tagged constants to a run; `lat.md/catalog.md#Catalog bundle` says bundle hashing pins the exact data every run started from so edits are visible in provenance and comparability checks.

## Source trace

`src/farmbench/catalog/loader.ts:337 hashCatalogBundle` constructs `canonicalHash({calendar, crops, products, equipment, parcels, animals, markets, certifications, community, labour, apiary, finance, grainHandling, events, documents, realism, sensors, varieties, water, landAuctions, runModes, negotiation, options, competitors, humanBaselines, climate, managementZones, genetics, ecosystemMarkets, supplyShocks, chains})`. Call site `:332`, inside `:286 buildCatalogBundle`. `CATALOG_DATA_DIR` at `:127`; cache fingerprint at `:150`.

Neither `SOURCE_REGISTER` (`catalog/source-register.ts:40`) nor `PROVISIONAL_REGISTER` (`catalog/provisional.ts:52`) is a field of `CatalogBundle` (`loader.ts:68-125`), so neither can be an input to the hash. Code-level constants such as `elevator.ts#PROVISIONAL_FREIGHT_CENTS_PER_KM` and `drying.ts#PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR` are likewise outside the bundle.

## Probe

Clean bundle: `22b2ffe4c777756b86348f4045a6e412b800cbe86c6566600582fe1c30c9c7cb`. After injecting an untagged price (and an untagged inline `provenance.source`) via `buildCatalogBundle`, the hash became `f83363cb979503480271f51abff18e7362899906f625bbc35a84f1c2714a75cb`. `buildError: null` — no assertion ran. Note that catalog rows do carry inline `provenance` objects (probe: product 0 `{source:'24 §4 starting inventory', confidence:'low'}`, channel 0 `{source:'estimate', confidence:'low'}`), but those are hashed as opaque data and are never checked against either register.

## What works

- Hash is canonical, deterministic, stable across independent loads, and included in `RunProvenance` via the run's `catalogHash` (`facade.ts:158`).
- `restoreRun` (`facade.ts:196-197`) rejects a snapshot whose stored catalog hash does not match the loaded bundle.

## What is broken or missing

- The hash binds *values*, not *tag status*. A constant can be added or edited without a source/provisional tag and receives a fresh, self-consistent hash; no comparison can tell "tagged" from "untagged".
- Because the registers are outside `CatalogBundle`, changing a citation, confidence or coverage row does not change any run identity at all.
- The hash therefore cannot be the provenance gate the docs describe; it is only a data fingerprint.

## Fix

Add `registerDigest` to `CatalogBundle` and `hashCatalogBundle` (computed from sorted register rows), bind the enumerated run-constant IDs into `buildResultProvenance` and `attemptContentHash`, and verify both on `restoreRun` and in `evaluateValidityGates`.
