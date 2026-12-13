# Stage 8 - Evidence and settlement

Question: does a budget breach block publication, or only produce an advisory profile?

## Assessment

Split answer.

- **p95 baseline breach**: blocks the release wrapper. `--collect` sets `publishable` from `performanceParity.pass` (`scripts/validity-gates.ts:661-667`), exits 1, and `runReleaseWorkflow` aborts (`scripts/release.ts:290-299`) and refuses to advance the baseline. It does **not** block `farmbench publish --evidence`, because `validityReleaseReport` has no performance gate (`src/farmbench/validity/gates.ts:438-557`).
- **`PERFORMANCE_BUDGETS` breach** (tick/observation/dispatch/etc.): advisory in practice. `runPerformanceSuite` is only called by `--self-check` (`scripts/validity-gates.ts:357`), which release never runs.
- **`--profile` p95 breach**: advisory - the command prints the failure but exits 0 (stage 5).

So a performance regression is observable in `--collect` output and can block the official release, but the named budgets and the standalone profile command are not gates.

## Fix

Add a performance gate to `ValidityEvidence`/`evaluateValidityGates`, run the budget suite in collection, and include `comparison.pass` in the `--profile` exit code.

Runtime: not re-probed.
