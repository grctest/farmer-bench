# Stage 01: Orientation — which constants need a source/provisional tag?

Audit lens: unsourced or untagged constants cannot reach a published run. This stage traces one step of the agent's `--seed 1` operational loop against **current** source. No source, test, config, lat.md, or golden artifact was modified by this audit.

## What works

`SOURCE_REGISTER` (`src/farmbench/catalog/source-register.ts:40`) carries confidence/tolerance/edition per constant; `REQUIRED_SOURCE_CONSTANT_IDS` (`:1440`) enumerates 89 required ids; `PROVISIONAL_REGISTER` (`provisional.ts:53`) inventories low-confidence estimates ([S]). `lat.md/catalog-domains.md#Registers and realism data` documents coverage failure for unlisted low-confidence constants ([S]). Probe: `assertSourceRegister(SOURCE_REGISTER)` no throw, `aggregateCoverage` missing = 0/89 ([R], `probe.json`).

## What is broken or missing for an AI agent

The registers are not exposed to the agent: `buildObservation`/`input-schema-fallbacks.ts` contain no source/provisional fields, and `public/catalog.ts:71-72` exports `buildCatalogBundle`/`hashCatalogBundle` but not `assertSourceRegister`, `aggregateCoverage` or `hashCatalogProvenance` ([S]).

## How to fix it

Add a `get_catalog_provenance` read-only tool (coverage counts, missing/untagged ids, provenance digest) and export the register helpers through `public/catalog.ts`; include a provenance block in observation ([S]).

## Evidence

Helper probe: register assertion passes, 89/89 coverage ([R]); caller/export grep ([S]).

## Design references

- `lat.md/catalog-domains.md#Registers and realism data` (15-19) — source + provisional registers and coverage.
- `lat.md/provenance-integrity.md#Canonical hashing` (9-15) — canonical SHA-256 identity.
- `lat.md/scripts-and-tooling.md#Catalog and methodology` (23-29), `#Calibration and release` (31-37).
- `lat.md/catalog-domains.md` (7) — bundle hash binds catalog tables.
- `README.md`.
