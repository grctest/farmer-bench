# Stage 02: Harness invocation — are the counts actually executed?

Audit lens: the seeded nightly validity artifact is actually reviewed and can block a release on regression. This stage traces one step of the agent's `--seed 1` operational loop against **current** source. No source, test, config, lat.md, or golden artifact was modified by this audit.

## What works

`scripts/validity-gates.ts#runNightly:162-191` parses `--examples`/`--driver-samples` via `countOption`, reads `--require-minimums`, and calls `runNightlyHarness({masterSeed,examples,driverSamples,days:1,requireMinimums})` ([S]). Probe printed `examples:4`, `driverSampleCount:2`, `requireMinimums:true` and a `seedSetHash` in the report ([R], `nightly.json`).

## What is broken or missing for an AI agent

Production defaults are available via `NIGHTLY_EXAMPLE_COUNT`/`NIGHTLY_DRIVER_SAMPLES` but are only used when the CLI flags are omitted ([S]). No release command invokes the harness, so the default run occurs only when an operator manually calls `validity:gates -- --nightly` ([S]).

## How to fix it

Register the nightly command in `RELEASE_COMMANDS` with defaults and persist the emitted counts/hash in `dist/release.json` ([S]).

## Evidence

Probe output fields ([R]); `runNightly` source ([S]).

## Design references

- `lat.md/validity.md#Nightly harness` (13-17) — sample counts, blocked conditions, hashed artifact.
- `lat.md/validity-evidence.md#Baselines` (7-11) — baseline regression evidence.
- `lat.md/validity.md#Publication gates` (7-11) — blocking result reaching publish decision.
- `lat.md/scripts-and-tooling.md#Calibration and release` (31-37) — release steps.
- `README.md`.
