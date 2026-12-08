# Nightly-harness-gate farmer

Audit lens: **the seeded nightly validity artifact is actually reviewed and can block a
release on regression**.

## Overall verdict

**Partially functional.** The prompt's suspected seam is no longer present: `runNightlyHarness`
is called by the release nightly step, `buildNightlyArtifact` is called, the step exits
non-zero when the report is blocked, and V11 is recomputed by a production verifier. What
remains is that the release nightly gate exercises a one-day horizon with day-granularity
drivers only, and never compares its artifact to a committed baseline.

## Technical result

- Release sequence includes `nightly-gate`: `validity:gates --nightly --require-minimums
  --out dist/nightly-report.json` (`release.ts:170-182`).
- `runNightly` calls `runNightlyHarness` and `buildNightlyArtifact`, and returns 1 when
  `report.blocked` or an artifact check mismatches (`validity-gates.ts:195-202`, `:271`).
- Defaults are the published minimums: `NIGHTLY_EXAMPLE_COUNT = 20000`,
  `NIGHTLY_DRIVER_SAMPLES = 2` (`nightly-harness.ts:66-69`); `--require-minimums` blocks a
  smaller run (`:331-338`).
- V11 is evaluated from `nightly` evidence; production verifiers recompute it through
  `collectVerifiedNightlyEvidence` -> `runReleaseNightlyHarness` (`production-verifiers.ts:94`,
  `evidence.ts:235-250`).
- The release nightly run passes `days: 1` and no `includeYearDrivers`
  (`validity-gates.ts:195-201`), so year-granularity drivers and a 365-day horizon are not
  sampled (`nightly-harness.ts:310-313`).
- The release nightly step passes no `--check`, so `reportHash`/`seedSetHash` are emitted but
  not compared to a committed artifact (`validity-gates.ts:213-251`).
- `validity:gates --collect` runs with `--baseline committed` (`release.ts:153`), and a
  failing baseline exits 1 (`validity-gates.ts:687`); but `publishable` in the artifact does
  not include the baseline result (`:667-668`).

## Economic result

Not assessed. No 365-day season executed. **Runtime: not re-probed.**

## Enhancement pass

Verdict `Partially functional -> Partially functional` (unchanged). Counts: 3
confirmed, 1 corrected, 0 invalidated, 0 new. NHG-04 was corrected:
`evaluateNightly` compares `blocked`/`baselinePass` as well as counts; the
`seedSetHash` gap remains.

## Evidence setup

Seed 42, current ruleset, "standard diversified farm", 365 days (shared brief). Source-verified
evidence only.

## Stage index

| # | Stage | Document | Result |
|---|-------|----------|--------|
| 1 | Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Functional |
| 2 | Harness invocation | [stage-2-harness-invocation.md](stage-2-harness-invocation.md) | Functional |
| 3 | Blocking report | [stage-3-blocking-report.md](stage-3-blocking-report.md) | Functional |
| 4 | Regression probe | [stage-4-regression-probe.md](stage-4-regression-probe.md) | Partially functional |
| 5 | Artifact wrapping | [stage-5-artifact-wrapping.md](stage-5-artifact-wrapping.md) | Functional |
| 6 | Baseline gate | [stage-6-baseline-gate.md](stage-6-baseline-gate.md) | Partially functional |
| 7 | Release wiring | [stage-7-release-wiring.md](stage-7-release-wiring.md) | Functional |
| 8 | Evidence and settlement | [stage-8-evidence-settlement.md](stage-8-evidence-settlement.md) | Partially functional |

## Findings

See [findings-and-fixes.md](findings-and-fixes.md): 2 Medium, 2 Low.
