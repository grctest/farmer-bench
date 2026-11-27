# Stage 1 — Orientation

Does the agent see what the nightly harness samples and what blocks a release?

**What works [S].** `lat.md/validity.md#Nightly harness:15-17` names `src/farmbench/validity/nightly-harness.ts#runNightlyHarness`, `#generateHarnessSeeds`, `NIGHTLY_EXAMPLE_COUNT` (20,000) and `NIGHTLY_DRIVER_SAMPLES` (2). The code matches: `nightly-harness.ts:65-68` sets both constants; `BlockingReport:41-57` defines `blocked`, `exampleFailures`, `driverSamples`, `exploitSamples`, `metamorphicFailures`, `endToEndFailures`, `driversSampled`, `horizonsSampled`, `yearDriversIncluded` and `seedSetHash`. `lat.md/validity.md:17` says `blocked` is true on zero samples, any failure, non-determinism, out-of-band driver, or below-minimum counts when `requireMinimums` is set.

**What is broken [S].** None of this is visible in the agent's season tools: `src/farmbench/engine/observe.ts#buildObservation` and `src/farmbench/tools/input-schema-fallbacks.ts` have no nightly/validity fields (grep: zero hits). The nightly CLI is an operator script, not a tool. An agent playing the 365-day season cannot learn that a nightly regression gate exists or that a release depends on it.

**Fix.** Add a `nightlyStatus` block to `buildObservation` (last report hash, `blocked`, sample counts) and a `get_nightly_gate` read tool.
