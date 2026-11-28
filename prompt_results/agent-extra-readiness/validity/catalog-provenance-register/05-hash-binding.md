# Stage 05: Hash binding — do tags reach the published digest?

Audit lens: unsourced or untagged constants cannot reach a published run. This stage traces one step of the agent's `--seed 1` operational loop against **current** source. No source, test, config, lat.md, or golden artifact was modified by this audit.

## What works

`hashCatalogProvenance()` (`loader.ts:293-299`) canonically hashes SOURCE_REGISTER, PROVISIONAL_REGISTER and REQUIRED_SOURCE_CONSTANT_IDS; the loaded bundle carries that digest in `provenance` ([S]/[R]). `lat.md/provenance-integrity.md#Canonical hashing` explains canonical SHA-256 stability ([S]).

## What is broken or missing for an AI agent

`hashCatalogBundle` (`:364-397`) hashes ~30 catalog tables but not the provenance digest, and `catalogHash` in sealed result provenance is `catalog.hash` (`engine/facade.ts:190,250`, `season/attempt.ts:347`) — so a tag edit changes `bundle.provenance` but not a published run's `catalogHash` ([S]). Probe confirms the two digests differ ([R]).

## How to fix it

Bind `provenance` into `hashCatalogBundle` (and therefore `catalogHash`), so changing any register row invalidates a previously sealed result fingerprint ([S]).

## Evidence

Probe digests: provenance `21fd260a…`, bundle hash `408500d4…`, not equal ([R]); source read of catalogHash plumbing ([S]).

## Design references

- `lat.md/catalog-domains.md#Registers and realism data` (15-19) — source + provisional registers and coverage.
- `lat.md/provenance-integrity.md#Canonical hashing` (9-15) — canonical SHA-256 identity.
- `lat.md/scripts-and-tooling.md#Catalog and methodology` (23-29), `#Calibration and release` (31-37).
- `lat.md/catalog-domains.md` (7) — bundle hash binds catalog tables.
- `README.md`.
