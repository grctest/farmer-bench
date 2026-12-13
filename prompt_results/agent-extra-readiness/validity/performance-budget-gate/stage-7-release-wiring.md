# Stage 7 - Release wiring

Question: is any performance/calibration failure part of `validityReleaseReport` or `runReleaseWorkflow`?

## What works

- Calibration: yes. The `calibration-report` step runs in release (`scripts/release.ts:129-140`), exits nonzero on blockers, and V8 is a mandatory gate (`src/farmbench/validity/gates.ts:287-298`).
- Performance p95 profile: partially. The `validity:gates --collect` step (`release.ts:141-158`) computes `performanceParity = comparePerformanceProfile(...)` and sets `publishable = report.publishable && verifiersSatisfied && performanceParity.pass` (`scripts/validity-gates.ts:661-667`); `runReleaseWorkflow` requires `publishable === true` in the collection artifact (`release.ts:308-312`), and the step exits 1 on failure.
- `--self-check` is not in `RELEASE_COMMANDS`, but it is not needed for calibration (covered) or p95 (covered by collect).

## What is broken

- `validityReleaseReport` contains no performance gate at all: `evaluateValidityGates` emits V1-V9/V13 and conditional V10-V12 (`gates.ts:438-557`). A performance failure is outside the report, so `farmbench publish --evidence` (the public `publish` command, `src/farmbench/cli.ts:273-292`) cannot see it - only the release wrapper's collect step can.
- `runPerformanceSuite` (the `PERFORMANCE_BUDGETS` checks) is only in `--self-check` (`scripts/validity-gates.ts:357`), so per-budget breaches never block a release.
- `--profile` does not gate on p95 (stage 5).

## Fix

Add a `V14` performance gate (or fold `performanceParity` into V5/V8 evidence) so `validityReleaseReport` and `publish` gate on it; run `runPerformanceSuite` in the collection.

Runtime: not re-probed.
