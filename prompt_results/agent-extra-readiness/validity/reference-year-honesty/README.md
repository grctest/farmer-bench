# Reference-year honesty audit

Lens: reference-year artifacts are recomputed from committed seeds (`finalHash`, outcome, NAV,
profit, harvested-lot counts) and checked for drift, while the check deliberately enforces **no
profitability floor**. The question is whether this slice is live, observable and honest - not
whether the farm is broadly profitable.

Repo root: `/workspace/farmer-bench`. This audit is read-only; the only writes are these report
documents.

## Method and compute note

Evidence was gathered statically: the in-scope `lat.md` docs and root `README.md`, then source
reads, greps and caller traces through `scripts/reference-year*.ts`,
`scripts/check-reference-year.ts`, `scripts/validity-gates.ts`, `scripts/release.ts`,
`src/farmbench/validity/{gates,evidence,reference-sample,publish-gate,production-verifiers}.ts` and
`src/farmbench/runner/{scripted,scripted-day-loop,scenario-library}.ts`.

No tests, test suites, benchmarks or season simulations were run (operator constraint). Where the
prompt asks for a `--seed 1` probe, the probe is resolved statically and the document names the exact
branch that would execute, or cites the file/symbol-level live-caller chain that stands in for it.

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
| Findings and fixes | [findings-and-fixes.md](findings-and-fixes.md) |

## Verdict in brief

- The drift checker is **not** boolean-only: it compares `finalHash`, outcome, opening/terminal NAV,
  profit and harvested-lot counts per attempt, plus the lens deltas and hashes. The suspected
  boolean-only seam is **not reproduced there**.
- The boolean-only seam is in **V5**: `src/farmbench/validity/gates.ts#evaluateReference` accepts
  `{ticks: 1460, navCents: <any finite number>, viable: true}` on assertion, with no link to the
  reference-year artifact or recomputation (`RYH-01`).
- The full reference check is currently **guaranteed red**: it asserts a README profit line that
  the root README does not contain (`RYH-02`).
- Harvested-lot counts are `0` on every committed seed, so that documented comparison is vacuous
  at the committed horizon (`RYH-05`).
- No profitability floor exists by design; the 1-cent floor that does exist is applied to
  recomputed values where it is a tautology (`RYH-07`).

## Findings by severity

| Severity | Count | Ids |
|---|---|---|
| Critical | 0 | - |
| High | 2 | RYH-01, RYH-02 |
| Medium | 7 | RYH-03, RYH-04, RYH-05, RYH-06, RYH-07, RYH-08, RYH-09 |
| Low | 4 | RYH-10, RYH-11, RYH-12, RYH-13 |

## Sources read

Docs (in-scope only): every non-test `lat.md/*.md` file, with focus on
`lat.md/validity-evidence.md#Baselines`, `lat.md/validity.md#Publication gates` and
`lat.md/scripts-and-tooling.md#Calibration and release`, plus root `README.md`.

Artifacts and code cited: `docs/reference/scripted-year-baseline.json`,
`scripts/reference-year.ts`, `scripts/reference-year-common.ts`,
`scripts/check-reference-year.ts`, `scripts/validity-gates.ts`, `scripts/release.ts`,
`src/farmbench/validity/{gates,evidence,reference-sample,publish-gate,production-verifiers,authority-map}.ts`,
`src/farmbench/runner/{scripted,scripted-day-loop,scenario-library}.ts`,
`src/farmbench/engine/{scoring,run-config}.ts`,
`src/farmbench/engine/state/advanced-systems-state.ts`,
`src/_elysia/app/src/{lens-evidence,baseline-evidence}.ts`, `package.json`, and the pinning tests
`tests/unit/{consequence-economics-calibration,runner/scripted,validity/release-verifiers,validity/mandatory-gates-fail-closed}.test.ts`.
