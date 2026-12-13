# Stage 6 - Baseline gate

Question: is baseline regression evidence evaluated and does it feed the V1-V9 decision via `evaluateValidityGates`?

## What works

The release's validity collection step passes `--baseline committed` (`scripts/release.ts:141-158`), which loads `COMMITTED_BASELINE_GATE_INPUT` and recomputes it through `evaluateRecomputedBaselineReleaseGate` (`scripts/validity-gates.ts:614-637`). The collection exits 1 when the baseline gate fails (`validity-gates.ts:687`), and the release loop aborts on a nonzero step (`release.ts:290-299`). Baseline evidence is documented as operator/heuristic evidence with independent recomputation (`lat.md/validity-evidence.md:7-11`, `src/farmbench/validity/baselines.ts`).

## What is broken

The baseline gate is not part of the `publishable` flag written to the collection artifact: `const publishable = report.publishable && verifiersSatisfied && performanceParity.pass` (`scripts/validity-gates.ts:665-667`) ignores `baselineGate.pass`, and `release.ts:308-312` checks only `validityCollection['publishable']`. It blocks only because the script's exit code is nonzero, i.e. via process wiring rather than the artifact. A caller that reads the artifact (for example `writeReleaseJson`, `release.ts:459-466`) sees `publishable: true` even when the baseline failed.

## Fix

Fold `baselineGate.pass` into `publishable` (and surface `baselineGate` reason) so the artifact and the exit code agree; keep the exit-code check.

Runtime: not re-probed.
