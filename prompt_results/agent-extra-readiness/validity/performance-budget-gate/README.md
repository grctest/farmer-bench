# Performance budget gate audit

Lens: performance budgets compare against a committed baseline and gate rather
than emit advisory profiles.

## Documents

| Stage | Document |
|---|---|
| 1 Orientation | [01-orientation.md](01-orientation.md) |
| 2 Measure | [02-measure.md](02-measure.md) |
| 3 Per-sample check | [03-per-sample-check.md](03-per-sample-check.md) |
| 4 Baseline compare | [04-baseline-compare.md](04-baseline-compare.md) |
| 5 Breach probe | [05-breach-probe.md](05-breach-probe.md) |
| 6 Calibration gate | [06-calibration-gate.md](06-calibration-gate.md) |
| 7 Release wiring | [07-release-wiring.md](07-release-wiring.md) |
| 8 Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) |

## Verdict

The p95 profile comparison against `PERFORMANCE_BASELINE` is a real gate on the
release collection (`publishable = report.publishable && verifiersSatisfied &&
performanceParity.pass`). The `PERFORMANCE_BUDGETS` absolute suite is not: it
runs only in `--self-check`, and `--self-check` is not a release command. The
non-strict comparison also silently skips labels missing from the baseline.

## Sources read

`lat.md/validity.md#Calibration and performance`,
`lat.md/validity.md#Performance profile evidence`,
`lat.md/validity.md#Publication gates`; code:
`src/farmbench/validity/performance.ts`, `scripts/validity-gates.ts`,
`scripts/release.ts`, `scripts/bench/check-budgets.ts`.
