# Stage 02: Bundle build — canonical hash from a `--seed 1` season

Audit lens: unsourced or untagged constants cannot reach a published run. This stage traces one step of the agent's `--seed 1` operational loop against **current** source. No source, test, config, lat.md, or golden artifact was modified by this audit.

## What works

`buildCatalogBundle` (`loader.ts:302-361`) now calls `assertSourceRegister` and `aggregateCoverage` and throws when required constants are missing (`:303-312`), then attaches `provenance: hashCatalogProvenance()` (`:358`) and `hash: hashCatalogBundle(bundle)` (`:359`) ([S]). Probe: loaded bundle has `hash=408500d4…` and `provenance=21fd260a…` ([R], `probe.json`).

## What is broken or missing for an AI agent

The two digests are separate: `bundle.hash` (which becomes run `catalogHash` via `engine/facade.ts:190,250`) is produced by `hashCatalogBundle` over catalog tables only ([S], `loader.ts:364-397`); `catalogHash !== provenance` ([R]). Register tags therefore travel beside the bundle, not inside its published hash (stage 5).

## How to fix it

Include `hashCatalogProvenance()` as a field inside `hashCatalogBundle`'s canonical object (or bind `catalogHash` to a combined digest) so a run's catalogHash proves which tags were in force ([S]).

## Evidence

Probe: `bundleHashEqualsProvenance:false` with both digests printed ([R]); source read of `hashCatalogBundle` table list ([S]).

## Design references

- `lat.md/catalog-domains.md#Registers and realism data` (15-19) — source + provisional registers and coverage.
- `lat.md/provenance-integrity.md#Canonical hashing` (9-15) — canonical SHA-256 identity.
- `lat.md/scripts-and-tooling.md#Catalog and methodology` (23-29), `#Calibration and release` (31-37).
- `lat.md/catalog-domains.md` (7) — bundle hash binds catalog tables.
- `README.md`.
