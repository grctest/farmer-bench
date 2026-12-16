# Nightly harness gate audit

Lens: the seeded nightly validity artifact is actually reviewed and can block a
release on regression.

## Documents

| Stage | Document |
|---|---|
| 1 Orientation | [01-orientation.md](01-orientation.md) |
| 2 Harness invocation | [02-harness-invocation.md](02-harness-invocation.md) |
| 3 Blocking report | [03-blocking-report.md](03-blocking-report.md) |
| 4 Regression probe | [04-regression-probe.md](04-regression-probe.md) |
| 5 Artifact wrapping | [05-artifact-wrapping.md](05-artifact-wrapping.md) |
| 6 Baseline gate | [06-baseline-gate.md](06-baseline-gate.md) |
| 7 Release wiring | [07-release-wiring.md](07-release-wiring.md) |
| 8 Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) |

## Verdict

The seeded harness is real and blocks release on absolute failures: the
production verifier supplies V11 to `validityReleaseReport`, and the release
table runs `--nightly --require-minimums`. The gap is regression detection
against a committed baseline - `buildNightlyArtifact` is written but never
compared with `--check` in any release path - plus year-granularity drivers
never being sampled from the CLI.

## Sources read

`lat.md/validity.md#Nightly harness`, `lat.md/validity-evidence.md#Baselines`,
`lat.md/validity.md#Publication gates`; code:
`src/farmbench/validity/nightly-harness.ts`, `scripts/validity-gates.ts`,
`scripts/release.ts`, `src/farmbench/validity/evidence.ts`,
`src/farmbench/validity/production-verifiers.ts`.
