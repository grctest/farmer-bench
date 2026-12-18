# Stage 2 - Catalog load

**Question:** trace `hashCatalogBundle` to confirm a bundle has a stable identity independent of state.

## What works

- `src/farmbench/catalog/loader.ts#hashCatalogBundle` (lines 422-470) builds one `canonicalHash` over every table of `CatalogBundle`: calendar, crops, products, equipment, parcels, animals, markets, certifications, community, labour, apiary, finance, lender, grainHandling, events, documents, realism, sensors, varieties, water, landAuctions, and the optional runModes, negotiation, options, competitors, humanBaselines, climate, managementZones, genetics, ecosystemMarkets, supplyShocks and chains, plus `provenance`.
- That field list matches the `CatalogBundle` interface (lines 88-123) exactly, so no loaded table escapes the hash.
- `buildCatalogBundle` (lines 357-419) validates cross-references first and then attaches `provenance: hashCatalogProvenance()` and `hash: hashCatalogBundle(bundle)`. `hashCatalogProvenance` (lines 336-342) hashes the source register, provisional register and required-constant list.
- `loadCatalogBundle` (lines 209-223) fingerprints every JSON file under `catalog/data/` by sorted path, mtime, size and SHA-256 content (`catalogFingerprint`, lines 169-183), reconciles a cached bundle against its recorded hash, and deep-freezes the returned bundle (line 329). A same-size edit with an unchanged mtime still invalidates.
- The hash input contains no `FarmState`, no run id and no clock, so bundle identity is independent of state. Live callers: `facade.ts#createRun` (line 147) and `#restoreRun` (line 261), `catalog/loader.ts#loadCatalogBundle` cache check (line 220) and `buildCatalogBundle` (line 417), and the public catalog barrel (`public/catalog.ts` line 72). `runner/difficulty.ts#applyDifficultyToCatalog` also calls it (line 187), but that helper itself has no live caller (F8).

## What is broken or missing for an AI agent

- **Hash-only identity, no retained catalog (F4).** The hash is stable, but nothing stores the catalog itself with a run; see stage 8.
- **A synthetic hash exists in a dead helper (F8).** `difficulty.ts#applyDifficultyToCatalog` (lines 167-190) reweights events and recomputes the hash. It has no live caller and would produce a hash `loadCatalogBundle` cannot reproduce.
- The hash is not purely a function of the bundle argument: `provenance` comes from module-level registers rather than the bundle's own `provenance` field. That is deliberate (register content is part of catalog identity), but it means `hashCatalogBundle(bundle)` should be read as "bundle content plus this build's provenance registers", not "bundle content alone". Documenting that would avoid a future caller assuming purity.

## How to fix

- Keep `hashCatalogBundle` as the single identity authority; add a short comment that provenance is process-level register content.
- Delete `applyDifficultyToCatalog` or make it return a bundle that is persisted with the run.
- Archive the catalog with the run (stage 8, F4).

## Evidence

- Source-verified: `catalog/loader.ts` lines 88-123, 169-183, 209-223, 329, 336-342, 357-419, 422-470; `public/catalog.ts` line 72; `difficulty.ts` line 187.
- Docs-verified: `lat.md/catalog.md#Catalog bundle` and `#Catalog cache`; `lat.md/catalog-loaders.md`.
