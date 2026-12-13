# Stage 1 - Orientation

Question: does the agent see what the nightly harness samples and what blocks a release?

## What works

The design docs spell out the contract: `runNightlyHarness` runs `NIGHTLY_EXAMPLE_COUNT` (20,000) randomized examples and `NIGHTLY_DRIVER_SAMPLES` (2) seeds per day-granularity driver, run twice for determinism; `blocked` covers zero samples, failures, non-determinism, out-of-band drivers and below-minimum counts when `requireMinimums` is set; `buildNightlyArtifact` wraps the report with a canonical `reportHash` (`lat.md/validity.md:13-17`). The CLI usage documents `--nightly`, `--master-seed`, `--examples`, `--driver-samples`, `--check`, `--out` and `--pretty` (`scripts/validity-gates.ts:53-85`).

## What is broken

Nothing blocking. The help text does not say that `--nightly` without `--require-minimums` is a smoke run rather than a gate; that distinction is only in the library doc comment (`src/farmbench/validity/nightly-harness.ts:76-84`). An agent invoking the exact command from the prompt (`--nightly --master-seed 1`) gets a report that can be `blocked: false` at arbitrarily small counts.

## Fix

Print the effective `requireMinimums` and a "gate vs smoke" label in the `nightly_gate` output, or make `--nightly` default to requiring minimums and add `--smoke` for the cheap path.

Runtime: not re-probed.
