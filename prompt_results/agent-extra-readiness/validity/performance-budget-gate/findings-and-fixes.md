# Findings and fixes - performance budget gate

Verdict: **Conditional pass** (lens: budgets compare against a committed baseline and gate rather than emit advisory profiles). Source-only audit; runtime not re-probed.

## High

### H-1 `PERFORMANCE_BUDGETS` checks never run on the release path

- Evidence: `runPerformanceSuite` (`src/farmbench/validity/performance.ts:154-192`) is the only caller of `measureBudget`/`checkBudget`; its only caller is `runSelfCheck` (`scripts/validity-gates.ts:357`), and `--self-check` is not in `RELEASE_COMMANDS` (`scripts/release.ts:118-191`). `runCollection` measures the profile but not the budget suite (`scripts/validity-gates.ts:658-667`).
- Impact: a tick/observation/dispatch/scoring/catalog-load/provider-day budget breach cannot block a release; only the p95 profile comparison can.
- Fix: run `runPerformanceSuite` in `--collect` and include its `pass`/`failures` in `publishable` (and the release artifact).

## Medium

### M-1 `--profile` exits 0 on a p95 baseline breach

- Evidence: `runProfile` computes `comparison = comparePerformanceProfile(profile)` (`scripts/validity-gates.ts:279`) and prints it, but `pass: labelCoverage.pass && parityView.pass` (`validity-gates.ts:309`) omits `comparison.pass`; the exit code follows `artifact.pass` (`:316`).
- Fix: include `comparison.pass` (and print `comparison.failures`).

### M-2 Performance is outside `validityReleaseReport`, so `publish` cannot gate on it

- Evidence: `evaluateValidityGates` emits V1-V9/V13 plus conditional V10-V12 (`src/farmbench/validity/gates.ts:438-557`); performance is only folded into the script-level `publishable` (`scripts/validity-gates.ts:661-667`) consumed by the release wrapper (`scripts/release.ts:308-312`). `farmbench publish` (`src/farmbench/cli.ts:273-292`) never sees it.
- Fix: add a performance gate id to `ValidityEvidence` and `evaluateValidityGates` (e.g. V14) or bind the profile verdict into an existing mandatory gate.

### M-3 Non-strict baseline comparison and an unused required-label contract

- Evidence: `--collect` calls `comparePerformanceProfile` (non-strict; unknown labels are skipped, `src/farmbench/validity/performance.ts:635-637`), while `comparePerformanceProfileStrict` (`performance.ts:651-677`) fails missing labels and `REQUIRED_PROFILE_LABELS` (`performance.ts:607-615`) has no caller.
- Fix: use the strict comparison in `--collect` and assert `REQUIRED_PROFILE_LABELS` coverage.

## Low

### L-1 `performanceProfileGate` has no caller

- Evidence: defined at `src/farmbench/validity/performance.ts:689-698`; no references outside the module and tests.
- Fix: use it in `scripts/validity-gates.ts` or remove it.

## Info

### I-1 The suspected "no production caller" seam is only partly true

`comparePerformanceProfile` has live callers at `scripts/validity-gates.ts:279`, `:359`, `:661`; `PERFORMANCE_BASELINE` is read by the comparison and by label coverage at `:280`; `checkBudget` is live through `measureBudget` inside `runPerformanceSuite`. The actual gap is that the budget suite and the publish command are not wired, not that the comparison is dead.
