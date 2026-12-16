# Reference-year honesty audit

Lens: reference-year artifacts are recomputed from committed seeds
(`finalHash`, `outcome`, NAV, profit, harvested-lot counts) and drift-checked,
while the check deliberately enforces no profitability floor.

## Documents

| Stage | Document |
|---|---|
| 1 Orientation | [01-orientation.md](01-orientation.md) |
| 2 Reference run | [02-reference-run.md](02-reference-run.md) |
| 3 Artifact read | [03-artifact-read.md](03-artifact-read.md) |
| 4 Independent recompute | [04-independent-recompute.md](04-independent-recompute.md) |
| 5 Drift check | [05-drift-check.md](05-drift-check.md) |
| 6 Boolean-only probe | [06-boolean-only-probe.md](06-boolean-only-probe.md) |
| 7 Profitability-floor probe | [07-profitability-floor-probe.md](07-profitability-floor-probe.md) |
| 8 Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) |

## Verdict

The suspected "boolean-only" seam is **not reproduced**: `check-reference-year.ts`
compares finalHash, outcome, opening/terminal NAV, profit and harvested-lot
counts, and cross-checks `profitable` against profit at a 1-cent floor with no
minimum-profit rejection. The real defects are elsewhere: the full check
includes a README prose assertion that the current README does not satisfy, the
artifact is parsed without schema validation, and the V5 gate that should
consume reference evidence is fed nothing from this path.

## Sources read

`lat.md/validity-evidence.md#Baselines`, `lat.md/validity.md`,
`lat.md/scripts-and-tooling.md#Calibration and release`, root `README.md`;
code: `scripts/check-reference-year.ts`, `scripts/reference-year-common.ts`,
`scripts/reference-year.ts`, `src/farmbench/validity/baselines.ts`,
`src/farmbench/validity/gates.ts`, `src/farmbench/validity/reference-sample.ts`.
