# Stage 08: Evidence and settlement — are registers advisory?

Audit lens: unsourced or untagged constants cannot reach a published run. This stage traces one step of the agent's `--seed 1` operational loop against **current** source. No source, test, config, lat.md, or golden artifact was modified by this audit.

## What works

Observable effects: bundle load throws on missing required source ids ([S]); calibration release throws on incomplete provisional coverage ([S]); the loaded bundle carries a provenance digest ([R]). These are real gate effects on the catalog/calibration paths.

## What is broken or missing for an AI agent

At the publication seam the registers are effectively advisory: `catalogHash` omits them ([S]/[R]) and the report writer does not gate on them ([S]); `dist/release.json` stores only step exit codes ([A]) and `calibration:report` is not a release step ([S]).

## How to fix it

Persist the provenance digest and coverage verdict in `dist/release.json` and make publication fail closed when either is absent or mismatched ([S]).

## Evidence

Runtime probes + artifact/caller reads as cited ([R]/[A]/[S]).

## Design references

- `lat.md/catalog-domains.md#Registers and realism data` (15-19) — source + provisional registers and coverage.
- `lat.md/provenance-integrity.md#Canonical hashing` (9-15) — canonical SHA-256 identity.
- `lat.md/scripts-and-tooling.md#Catalog and methodology` (23-29), `#Calibration and release` (31-37).
- `lat.md/catalog-domains.md` (7) — bundle hash binds catalog tables.
- `README.md`.
