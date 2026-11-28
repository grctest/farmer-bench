# Stage 08: Evidence and settlement — is the nightly artifact advisory?

Audit lens: the seeded nightly validity artifact is actually reviewed and can block a release on regression. This stage traces one step of the agent's `--seed 1` operational loop against **current** source. No source, test, config, lat.md, or golden artifact was modified by this audit.

## What works

The emitted nightly JSON is a real content-addressed report with a `blocked` bit and a `--check` hash comparison that returns 1 ([S]/[R]). An operator who runs it can review sampled drivers and seed hash ([R]).

## What is broken or missing for an AI agent

Because no release step runs or consumes nightly, a regression does not block publication; the artifact is advisory at the release seam ([S]/[A]). The `--collect` artifact also lacks V10 and V1-V5/V8 by default ([R], `collect.json`).

## How to fix it

Wire a blocking nightly release step, merge its verdict into `validityReleaseReport`, and persist the artifact hash in `dist/release.json` ([S]).

## Evidence

Runtime probes + release artifact/source reads ([R]/[A]/[S]).

## Design references

- `lat.md/validity.md#Nightly harness` (13-17) — sample counts, blocked conditions, hashed artifact.
- `lat.md/validity-evidence.md#Baselines` (7-11) — baseline regression evidence.
- `lat.md/validity.md#Publication gates` (7-11) — blocking result reaching publish decision.
- `lat.md/scripts-and-tooling.md#Calibration and release` (31-37) — release steps.
- `README.md`.
