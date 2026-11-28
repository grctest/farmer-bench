# Stage 03: Blocking report — is the emitted JSON reviewable?

Audit lens: the seeded nightly validity artifact is actually reviewed and can block a release on regression. This stage traces one step of the agent's `--seed 1` operational loop against **current** source. No source, test, config, lat.md, or golden artifact was modified by this audit.

## What works

`runNightly` prints `blocked`, `reportHash`, `exampleFailures`, `metamorphicFailures`, `exploitViolations`, `driverSamples` and the full `artifact` (`:216-238`) ([S]). `runNightlyHarness` report includes `seedSetHash`, `driversSampled`, `horizonsSampled`, `yearDriversIncluded`, `endToEndFailures` ([S]). Probe: report keys include all of these, with `seedSetHash=792c4e6b…` and ten drivers sampled ([R], `nightly.json`).

## What is broken or missing for an AI agent

`seedSetHash` is nested under `artifact.report`, not a top-level JSON key ([R]). A consumer reading only top-level fields will miss it; the `--check` path compares only `reportHash`, not the seed-set hash or sampled scope ([S]: `runNightly:193-215`).

## How to fix it

Promote `seedSetHash`, `driversSampled`, `horizonsSampled` and `belowMinimums` to top-level fields and include them in the `--check` comparison ([S]).

## Evidence

Probe `reportKeys` list and `seedSetHash` value ([R]); `--check` source ([S]).

## Design references

- `lat.md/validity.md#Nightly harness` (13-17) — sample counts, blocked conditions, hashed artifact.
- `lat.md/validity-evidence.md#Baselines` (7-11) — baseline regression evidence.
- `lat.md/validity.md#Publication gates` (7-11) — blocking result reaching publish decision.
- `lat.md/scripts-and-tooling.md#Calibration and release` (31-37) — release steps.
- `README.md`.
