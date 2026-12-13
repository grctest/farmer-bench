# Stage 3 - Blocking report

Question: inspect `blocked`, `exampleFailures`, `metamorphicFailures`, `exploitViolations`, `driverSamples` and the seed-set hash in the emitted JSON.

## What works

`BlockingReport` (`src/farmbench/validity/nightly-harness.ts:42-64`) carries `examples`, `exampleFailures`, `driverSamples`, `exploitSamples`, `metamorphicFailures`, `endToEndFailures`, `blocked`, `driversSampled`, `horizonsSampled`, `yearDriversIncluded` and `seedSetHash`. `blocked` is computed from all failure channels plus non-determinism and out-of-band drivers (`nightly-harness.ts:332-348`). The `nightly_gate` JSON emits `blocked`, `reportHash`, `exampleFailures` (first 20), `metamorphicFailures`, flattened `exploitViolations`, `driverSamples` and the full artifact (`scripts/validity-gates.ts:252-266`). The seed-set hash is `canonicalHash({seeds, exploitSeeds})` (`nightly-harness.ts:349`).

## What is broken

The seed-set hash is emitted but not consumed by the gate: `nightlyEvidenceFrom` (`nightly-harness.ts:384-410`) returns only `blocked`, `baselinePass`, `examples` and distinct driver sample count, and `evaluateNightly` (`src/farmbench/validity/gates.ts:583-610`) checks only those fields. A change in the sampled seed set that still passes the harness is invisible to V11. `--check` can compare `reportHash`/`seedSetHash` against a prior artifact (`scripts/validity-gates.ts:213-249`), but the release workflow does not pass `--check` (see stage 7).

## Fix

Carry `seedSetHash` (and `reportHash`) into `nightlyEvidenceFrom` and have `evaluateNightly` compare them against an expected baseline artifact.

Runtime: not re-probed.
