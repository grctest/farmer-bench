# Stage 05: Artifact wrapping — is there a content-hashed reviewable artifact?

Audit lens: the seeded nightly validity artifact is actually reviewed and can block a release on regression. This stage traces one step of the agent's `--seed 1` operational loop against **current** source. No source, test, config, lat.md, or golden artifact was modified by this audit.

## What works

`buildNightlyArtifact` (`nightly-harness.ts:357`) wraps the report with `schemaVersion:1` and `canonicalHash(report)`; `runNightly:192` builds it and `:233` prints it ([S]). Probe: `artifactKeys=[schemaVersion,masterSeed,reportHash,report]`, `reportHash=e5c0e927…` ([R], `nightly.json`).

## What is broken or missing for an AI agent

The artifact is printed to stdout only; no `--out` option writes it to disk, so a prior artifact for `--check` must be captured manually by an operator ([S]). No release command persists it ([S]).

## How to fix it

Add `--out <artifact.json>` to `runNightly`, commit a nightly profile artifact, and persist its `reportHash` in `dist/release.json` ([S]).

## Evidence

Probe artifact keys/hash ([R]); CLI usage text `:48-84` has no `--out` for nightly ([S]).

## Design references

- `lat.md/validity.md#Nightly harness` (13-17) — sample counts, blocked conditions, hashed artifact.
- `lat.md/validity-evidence.md#Baselines` (7-11) — baseline regression evidence.
- `lat.md/validity.md#Publication gates` (7-11) — blocking result reaching publish decision.
- `lat.md/scripts-and-tooling.md#Calibration and release` (31-37) — release steps.
- `README.md`.
