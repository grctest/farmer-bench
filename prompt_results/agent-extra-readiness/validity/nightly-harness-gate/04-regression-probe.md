# Stage 04: Regression probe — does `blocked` flip on regression?

Audit lens: the seeded nightly validity artifact is actually reviewed and can block a release on regression. This stage traces one step of the agent's `--seed 1` operational loop against **current** source. No source, test, config, lat.md, or golden artifact was modified by this audit.

## What works

`buildNightlyArtifact` is now called in `runNightly:192`; the artifact carries `schemaVersion:1`, `reportHash` and `report` ([S]). `--check <artifact.json>` compares `reportHash` and returns 1 on mismatch (`:197-215`, `:239`) ([S]). Probe with low counts + `--require-minimums` produced `blocked:true` and exit 1, demonstrating the below-minimum regression path ([R], `nightly.json`).

## What is broken or missing for an AI agent

No probe altered a runtime driver or lowered counts *without* `--require-minimums` in this audit, so the pure-invariant/driver regression flip is source-verified rather than runtime-probed ([S]). The sample counts are operator-controlled CLI inputs, not a committed manifest, so a regression probe can be weakened by omitting the flag ([S]).

## How to fix it

Pin production counts and `requireMinimums:true` in a committed nightly profile used by release; add a scratch-tamper probe that changes a driver result and asserts `blocked:true` without CLI weakening ([S]).

## Evidence

Probe: blocked:true, exit 1, reportHash `e5c0e927…` ([R]); source for artifact/check ([S]).

## Design references

- `lat.md/validity.md#Nightly harness` (13-17) — sample counts, blocked conditions, hashed artifact.
- `lat.md/validity-evidence.md#Baselines` (7-11) — baseline regression evidence.
- `lat.md/validity.md#Publication gates` (7-11) — blocking result reaching publish decision.
- `lat.md/scripts-and-tooling.md#Calibration and release` (31-37) — release steps.
- `README.md`.
