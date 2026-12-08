# Performance-budget-gate audit

Narrow systems lens: do performance budgets compare against a committed
baseline and gate, rather than emit advisory profiles?

- Entity: FarmBench validity performance/calibration.
- Prompt: `prompts/extra-prompts/validity/14-performance-budget-gate-farmer.md`
- Fixed setup: seed 42, current ruleset, opening scenario "standard diversified
  farm", horizon 365 days. Runtime **not re-probed**.

## Overall verdict

**Partially functional.** The committed-baseline comparison is live in the
release path: `runCollection` computes `comparePerformanceProfile` and folds
`performanceParity.pass` into `publishable` (`scripts/validity-gates.ts:661,667-668`),
and the calibration acceptance gate is a release command whose failure exits
nonzero (`scripts/calibration-report.ts:1310,1351-1359,1443-1446`). The
per-budget suite (`PERFORMANCE_BUDGETS` / `checkBudget`) is **not** on the
release path — it runs only under `--self-check`, which is not a
`RELEASE_COMMANDS` entry (`scripts/release.ts:118-190`).

Technical result: baseline p95 gate is wired; per-label budget checks are
advisory; calibration gate is wired but currently always blocks because of
unobserved analyst bands.

Economic result: not applicable (release-integrity lens).

## Stage documents

| Stage | Document | Verdict |
| --- | --- | --- |
| 1 Orientation | [stage-01-orientation.md](stage-01-orientation.md) | Fully functional |
| 2 Measure | [stage-02-measure.md](stage-02-measure.md) | Partially functional |
| 3 Per-sample check | [stage-03-per-sample-check.md](stage-03-per-sample-check.md) | Partially functional |
| 4 Baseline compare | [stage-04-baseline-compare.md](stage-04-baseline-compare.md) | Fully functional |
| 5 Breach probe | [stage-05-breach-probe.md](stage-05-breach-probe.md) | Fully functional |
| 6 Calibration gate | [stage-06-calibration-gate.md](stage-06-calibration-gate.md) | Partially functional |
| 7 Release wiring | [stage-07-release-wiring.md](stage-07-release-wiring.md) | Partially functional |
| 8 Evidence and settlement | [stage-08-evidence-settlement.md](stage-08-evidence-settlement.md) | Partially functional |

## Enhancement pass

Re-verified against current source (no runtime re-probe). Counts: 3 confirmed,
0 corrected, 0 invalidated, 2 new. Verdict: `Partially functional ->
Partially functional` (unchanged). New: `--profile` exits 0 on a p95 breach
(NEW-01, Medium) and the strict profile gate has no caller (NEW-02, Low).

Findings: [findings-and-fixes.md](findings-and-fixes.md)
Verification: [verification.md](verification.md)
