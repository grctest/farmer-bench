# Stage 4 - Baseline compare

Question: does `comparePerformanceProfile` compare p95 against `PERFORMANCE_BASELINE` tolerances?

## What works

`comparePerformanceProfile(profile, baseline = PERFORMANCE_BASELINE)` (`src/farmbench/validity/performance.ts:623-648`) walks each sample, fails any shard parity mismatch, looks up the label in `expectedP95Ms`, applies `limit = ceil(expected * toleranceMultiplier)` and pushes a failure when `p95Ms > limit`. It returns `{pass, failures}`. The strict variant (`performance.ts:651-677`) additionally fails labels missing from the baseline, and `performanceProfileGate` (`performance.ts:689-698`) selects strict or non-strict.

Live callers: `scripts/validity-gates.ts:279` (`--profile`), `:359` (`--self-check`) and `:661` (`--collect`). `PERFORMANCE_BASELINE` is also read at `validity-gates.ts:280` to check label coverage in `--profile`.

## What is broken

`--collect` uses the non-strict comparison: a measured profile that omits a baseline label produces no failure, and `REQUIRED_PROFILE_LABELS` (`performance.ts:607-615`) is never consulted anywhere. `performanceProfileGate` and `comparePerformanceProfileStrict` have no callers outside `performance.ts` and tests.

## Fix

Use `comparePerformanceProfileStrict` (or `performanceProfileGate({strict:true})`) in `--collect` and assert `REQUIRED_PROFILE_LABELS` coverage.

Runtime: not re-probed.
