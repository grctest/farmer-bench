# Stage 3 — Blocking report

**Intent.** Prompt §3 expects the nightly JSON to expose `blocked`, `exampleFailures`, `metamorphicFailures`, `exploitViolations`, `driverSamples`, and the seed-set hash.

**What the report computes.** `src/farmbench/validity/nightly-harness.ts#runNightlyHarness:324` builds `blocked` from zero samples, minimums, example/metamorphic/end-to-end failures, exploit margin violations, and driver determinism/band failures. The returned `BlockingReport` has 11 fields (`:344`): `examples`, `exampleFailures`, `driverSamples`, `exploitSamples`, `metamorphicFailures`, `endToEndFailures`, `blocked`, `driversSampled`, `horizonsSampled`, `yearDriversIncluded`, `seedSetHash`.

**--seed 1 probe (real output).** Emitted JSON keys from `bun scripts/validity-gates.ts --nightly --master-seed 1` are exactly:
`kind, masterSeed, examples, driverSampleCount, blocked, exampleFailures, metamorphicFailures, exploitViolations, driverSamples`.
`blocked: false`, all failure arrays empty, 20 driver samples. A second probe calling `runNightlyHarness({ masterSeed: '1', examples: 8, driverSamples: 1 })` returned `seedSetHash: a36b71223d7ddf65a294810b572b55941c14638d57ca51c82a40ebe693a1faff`, confirming the field is computed but not printed by the CLI.

**Live-caller chain.** `scripts/validity-gates.ts#runNightly:131` constructs the emitted object by hand, selecting only nine fields; no reader exists for `seedSetHash`, `endToEndFailures`, `driversSampled`, `horizonsSampled`, or `yearDriversIncluded`. `scripts/validity-gates.ts#runNightly:147` returns `report.blocked ? 1 : 0`.

**What works.** `blocked` flips correctly: with `driverWithinBand` forced to return `false` in a throwaway copy, the same command exited **1** with `blocked: true` and every `driverSamples[].inBand: false` (source restored after the probe).

**What is broken.** The seed-set commitment and end-to-end/hash failures are invisible in the artifact an agent reviews; a reviewer cannot verify which seeds were sampled or whether two identical runs diverged. The report is also flattened: `exploitSamples` becomes only a list of violations, losing margin data.

**Fix.** In `scripts/validity-gates.ts#runNightly`, spread the full report (`...report`) or explicitly add `seedSetHash`, `endToEndFailures`, `driversSampled`, `horizonsSampled`, `yearDriversIncluded`, and the artifact `reportHash` (stage 5). Add a test asserting the emitted keys include `seedSetHash`.
