# Stage 01: Orientation — what does nightly sample and what blocks?

Audit lens: the seeded nightly validity artifact is actually reviewed and can block a release on regression. This stage traces one step of the agent's `--seed 1` operational loop against **current** source. No source, test, config, lat.md, or golden artifact was modified by this audit.

## What works

`nightly-harness.ts` exports `NIGHTLY_EXAMPLE_COUNT = 20_000` (`:65`) and `NIGHTLY_DRIVER_SAMPLES = 2` (`:68`); `runRandomizedExamples` (`:224`) rotates four probe families and per-day-granularity drivers are each run twice for determinism/band checks ([S]). `lat.md/validity.md#Nightly harness` documents `blocked` conditions including below-minimum counts when `requireMinimums` is set ([S]). Probe with `--examples 4 --driver-samples 2 --require-minimums`: `blocked:true`, exit 1 ([R], `nightly.json`).

## What is broken or missing for an AI agent

The doc says the release gate passes `requireMinimums:true`, but `RELEASE_COMMANDS` has no nightly step at all (stage 7), so that assertion is currently aspirational ([S]: doc line 17 vs `release.ts:94-119`).

## How to fix it

Add a nightly release step with `--require-minimums` and full production counts, or update the design doc to state nightly is review-only until wired ([S]).

## Evidence

Runtime nightly probe + doc/source comparison ([R]/[S]).

## Design references

- `lat.md/validity.md#Nightly harness` (13-17) — sample counts, blocked conditions, hashed artifact.
- `lat.md/validity-evidence.md#Baselines` (7-11) — baseline regression evidence.
- `lat.md/validity.md#Publication gates` (7-11) — blocking result reaching publish decision.
- `lat.md/scripts-and-tooling.md#Calibration and release` (31-37) — release steps.
- `README.md`.
