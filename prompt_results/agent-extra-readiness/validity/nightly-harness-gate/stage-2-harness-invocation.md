# Stage 2 - Harness invocation

Question: are `NIGHTLY_EXAMPLE_COUNT` examples and `NIGHTLY_DRIVER_SAMPLES` driver samples actually executed?

## What works

`runNightlyHarness` defaults `examples` to `NIGHTLY_EXAMPLE_COUNT` (20,000) and `driverSamples` to `NIGHTLY_DRIVER_SAMPLES` (2) (`src/farmbench/validity/nightly-harness.ts:66-69`, `:260-261`), generates deterministic seeds via `generateHarnessSeeds`, runs the four randomized probe families (`runRandomizedExamples`), runs each day driver twice per seed and compares terminal hashes plus the driver's own opening NAV (`nightly-harness.ts:313-330`), folds in exploit margin samples, metamorphic failures and an end-to-end create/advance/score check (`nightly-harness.ts:280-318`).

The release path uses `runReleaseNightlyHarness` (`nightly-harness.ts:355-380`), which forces `requireMinimums: true` and throws if the executed counts or distinct sampled seeds fall below the published minimums. It is called by `collectVerifiedNightlyEvidence` (`src/farmbench/validity/evidence.ts:238`), which `createProductionVerifiers` invokes (`src/farmbench/validity/production-verifiers.ts:94`).

## What is broken

Nothing: production counts are executed on the release path. The plain `--nightly` script path passes `days: 1` and does not force minimums unless `--require-minimums` is given (`scripts/validity-gates.ts:180-197`), but that is the documented smoke mode.

## Fix

None required for the gate; see stage 1 for the smoke/gate labelling suggestion.

Runtime: not re-probed.
