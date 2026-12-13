# Stage 8 - Evidence and settlement

Question: does a fixed-seed regression produce an observable release block, or is the artifact advisory?

## Assessment

A regression that the harness detects (a failing example, non-deterministic driver, out-of-band NAV, exploit margin violation, metamorphic failure or below-minimum count under `--require-minimums`) sets `blocked: true` (`src/farmbench/validity/nightly-harness.ts:335-346`), makes `runNightly` exit 1 (`scripts/validity-gates.ts:272`), and stops `runReleaseWorkflow` at the `nightly-gate` step (`scripts/release.ts:290-299`). That is an observable release block, so the artifact is not merely advisory.

The gap is regression *relative to a known-good baseline*: `reportHash` and `seedSetHash` are recorded but never compared (no `--check` in release, no committed artifact), and the V11 gate consumes only the boolean fields (`src/farmbench/validity/gates.ts:583-610`). A silent change that still passes every absolute check would not block.

## Fix

Commit a nightly baseline artifact, pass `--check` from the release step, and carry `seedSetHash`/`reportHash` into V11 evidence. Then a fixed-seed regression is both observable and blocking.

Runtime: not re-probed; no nightly run was executed.
