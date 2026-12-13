# Performance-budget-gate farmer - audit index

Lens: performance budgets compare against a committed baseline and gate rather than emit advisory profiles.

## Overall verdict

**Conditional pass.** The committed p95 baseline comparison does gate the release wrapper: `comparePerformanceProfile` is called in `--collect` and its verdict is folded into `publishable` (`scripts/validity-gates.ts:661-667`), which `runReleaseWorkflow` requires to be true (`scripts/release.ts:308-312`). But the named `PERFORMANCE_BUDGETS` checks only run under `--self-check`, which is not in `RELEASE_COMMANDS`, so a tick/observation/dispatch budget breach cannot block a release; and the standalone `--profile` command exits 0 on a p95 breach because its `pass` omits the comparison verdict.

## Technical result

- 1 High, 3 Medium, 1 Low, 1 Info findings (see `findings-and-fixes.md`).
- Runtime: **not re-probed**. Source-only audit; no performance suite or profile was executed.

## Economic result

Not applicable: this lens is release gating. For the farmer, the practical effect is that a slow season loop is not a release blocker unless it trips the p95 profile; the per-tick budgets are informational.

## Documents

- `stage-1-orientation.md` ... `stage-8-evidence-settlement.md`.
- `findings-and-fixes.md`.

## Design docs cited

`lat.md/validity.md#Calibration and performance`; `lat.md/validity.md#Performance profile evidence`; `lat.md/validity.md#Publication gates`; root `README.md`.

## Source anchors

`src/farmbench/validity/performance.ts`, `src/farmbench/validity/calibration.ts`, `scripts/validity-gates.ts`, `scripts/release.ts`, `scripts/calibration-report.ts`.
