# Stage 07: Publication attempt — is an untagged constant rejected through the tool surface?

Audit lens: unsourced or untagged constants cannot reach a published run. This stage traces one step of the agent's `--seed 1` operational loop against **current** source. No source, test, config, lat.md, or golden artifact was modified by this audit.

## What works

`farmbench catalog check` (`cli/commands/catalog.ts:39`) prints `catalogHash`; `catalog_lint.ts` calls `assertSourceRegister`; `buildCatalogBundle` blocks missing required ids at load ([S]). These are real checks on the catalog path.

## What is broken or missing for an AI agent

`writeSeasonReport` (`season/reports.ts:292-299`) calls only `assertPublicArtifactDisclosesNoSeed` then writes; it never asserts register coverage or compares run `catalogHash` to a committed provenance digest ([S]). A report can be published with a `catalogHash` whose tag set is unknown ([S]/[R]).

## How to fix it

Accept `catalogHash` + `hashCatalogProvenance()` in `writeSeasonReport` (or in `evaluatePublicationGate`), verify equality with the committed bundle artifact, and refuse publication on mismatch ([S]).

## Evidence

Source read of publication write and catalog Hash plumbing ([S]); no runtime publication probe authored (no hand-authored passing report, per prompt) ([S]).

## Design references

- `lat.md/catalog-domains.md#Registers and realism data` (15-19) — source + provisional registers and coverage.
- `lat.md/provenance-integrity.md#Canonical hashing` (9-15) — canonical SHA-256 identity.
- `lat.md/scripts-and-tooling.md#Catalog and methodology` (23-29), `#Calibration and release` (31-37).
- `lat.md/catalog-domains.md` (7) — bundle hash binds catalog tables.
- `README.md`.
