# Stage 3 — Blocking report

Inspect `blocked`, `exampleFailures`, `metamorphicFailures`, `exploitViolations`, `driverSamples` and the seed-set hash in the emitted JSON.

**Runtime probe [R]:** `--nightly --master-seed 1` emitted `kind:'nightly_gate'`, `blocked:false`, `examples:20000`, `driverSampleCount:2`, `exampleFailures:[]`, `metamorphicFailures:[]`, `exploitViolations:[]`, `driverSamples` with 20 rows, and exit 0. The `seedSetHash` key was **not present** in the emitted JSON.

**Source-verified [S].** `src/farmbench/validity/nightly-harness.ts#runNightlyHarness:333-345` returns a `BlockingReport` that *does* include `seedSetHash: canonicalHash({seeds, exploitSeeds})` (`:344`). But `scripts/validity-gates.ts#runNightly:156-174` hand-picks the printed fields (`:159-170`) and omits `seedSetHash`, `driversSampled`, `horizonsSampled`, `yearDriversIncluded` and `endToEndFailures`. So the agent/operator cannot review the sampled seed set from the artifact even though the harness computed it.

**What works [S].** `blocked` is computed from every failure family (`:324-332`): zero examples/drivers, below-minimums, example/metamorphic/end-to-end failures, exploit margin violation, or any non-deterministic/out-of-band driver sample. Exit code tracks it at `scripts/validity-gates.ts:175`.

**Fix.** Print the full `BlockingReport` (or call `buildNightlyArtifact` and print that) so `seedSetHash`, sampled drivers/horizons and end-to-end failures are reviewable.
