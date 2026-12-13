# Stage 5 - Breach probe

Question: inflate one p95 past the tolerance; does `comparePerformanceProfile` report a failure?

## What works

Statically, yes: for a sample with a known label, `p95Ms > ceil(expected * 3)` appends `${label}: p95 Xms > Yms` and sets `pass: false` (`src/farmbench/validity/performance.ts:635-646`). A parity failure also fails. `--collect` folds the verdict into `publishable` (`scripts/validity-gates.ts:661-667`) and exits 1, so the release blocks (`scripts/release.ts:290-299`).

## What is broken

The standalone `--profile` command computes the comparison (`scripts/validity-gates.ts:279`) and includes it in the output, but its exit `pass` is only `labelCoverage.pass && parityView.pass` (`validity-gates.ts:309`) - `comparison.pass` is omitted. An inflated p95 therefore prints a failure and still exits 0. Also, an inflated p95 for a label absent from `PERFORMANCE_BASELINE` is ignored entirely by the non-strict comparison.

## Fix

Include `comparison.pass` in `runProfile`'s `pass` (and print `comparison.failures`).

Runtime: not re-probed; no p95 was inflated in a real profile.
