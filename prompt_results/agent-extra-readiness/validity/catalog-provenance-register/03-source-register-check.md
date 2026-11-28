# Stage 03: Source register check — does load reject an unsourced row?

Audit lens: unsourced or untagged constants cannot reach a published run. This stage traces one step of the agent's `--seed 1` operational loop against **current** source. No source, test, config, lat.md, or golden artifact was modified by this audit.

## What works

`buildCatalogBundle:303-312` is a live production caller of `assertSourceRegister` and `aggregateCoverage`; any missing required id throws `TypeError('source register is missing required constants: …')` before cross-reference validation ([S]). `scripts/catalog_lint.ts:16` also calls the assertion ([S]). Probe: 89/89 covered, no throw ([R]).

## What is broken or missing for an AI agent

The assertion validates the register's own shape and required-id coverage, not that every *price constant consumed by the engine* appears in the register ([S]). `market-sale-paths.ts#gradeDiscountFromPriceCents` consumes engine/catalog numbers without consulting `SOURCE_REGISTER` ([S]). No injection probe edited a tag, per prompt instruction ([S]).

## How to fix it

Derive the required-id set from the engine's actual constant reads (or a generated manifest) rather than a hand-maintained list; add a negative test that removes a consumed id and asserts `buildCatalogBundle` throws ([S]).

## Evidence

Caller chain: `loadCatalogBundle` → `buildCatalogBundle` → assertions ([S]); runtime coverage 89/89 ([R]).

## Design references

- `lat.md/catalog-domains.md#Registers and realism data` (15-19) — source + provisional registers and coverage.
- `lat.md/provenance-integrity.md#Canonical hashing` (9-15) — canonical SHA-256 identity.
- `lat.md/scripts-and-tooling.md#Catalog and methodology` (23-29), `#Calibration and release` (31-37).
- `lat.md/catalog-domains.md` (7) — bundle hash binds catalog tables.
- `README.md`.
