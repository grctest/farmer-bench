# Findings and fixes

## F14-1 — Medium — Per-budget suite is not on the release path

- Severity: Medium
- Evidence class: source-verified
- File/symbol: `src/farmbench/validity/performance.ts#runPerformanceSuite`
  → `#measureBudget` → `#checkBudget`; caller
  `scripts/validity-gates.ts#runSelfCheck` (`:357,381-388`).
- Why: `--self-check` is not among `RELEASE_COMMANDS`
  (`scripts/release.ts:118-190`). Only the p95 baseline comparison runs during
  release (`runCollection`). A regression on a single hot-path budget (tick,
  observation, dispatch, scoring) is therefore advisory.
- Exact fix: add a `--self-check` (or a dedicated `--performance-budgets`)
  step to `RELEASE_COMMANDS` before `validity-gates --collect`, and make its
  exit code blocking.
- Positive regression: force one budget over its limit; release must stop at
  that step.
- Negative regression: healthy budgets keep release green past the step.

## F14-2 — Medium — Missing profile label is silently skipped on the release compare

- Severity: Medium
- Evidence class: source-verified
- File/symbol: `src/farmbench/validity/performance.ts#comparePerformanceProfile`
  (`:638-642`); caller `scripts/validity-gates.ts#runCollection` (`:661`).
- Why: unknown labels hit `continue`, so a dropped realism-heavy or grid case
  produces no failure. `--profile` guards this with its own `labelCoverage`
  (`scripts/validity-gates.ts:280-311`) but `runCollection` does not.
- Exact fix: call `comparePerformanceProfileStrict` (or assert
  `REQUIRED_PROFILE_LABELS` are all present) inside `runCollection`.
- Positive regression: remove one sample label; `--collect` must exit nonzero.
- Negative regression: full profile still passes.

## F14-3 — Medium — Calibration acceptance permanently blocks the release chain

- Severity: Medium
- Evidence class: source-verified
- File/symbol: `src/farmbench/validity/calibration.ts#calibrationAcceptanceGate`
  → `scripts/calibration-report.ts#runCalibrationReport`
  (`:1310,1351-1359,1443-1446`) → `scripts/release.ts#RELEASE_COMMANDS`.
- Why: `market-analyst-accuracy` and `market-analyst-bias` have no observation,
  so the gate returns `ok:false`, `calibration:report` exits 1, and the release
  stops there every time. No downstream gate (performance parity, publish) can
  ever be the deciding one, which hides whether those are live.
- Exact fix: either record the two analyst observations, add them to a documented
  exclusion registry, or run `calibration:report --report-only` in release while
  keeping the acceptance gate as a separate explicitly-named blocking step.
- Positive regression: with the bands resolved/waived, the step passes and a
  later deliberately-broken step is the one that blocks.
- Negative regression: a genuinely out-of-band value still exits 1.
