# Prompt: The performance-budget-gate farmer

Audit of `prompts/extra-prompts/validity/14-performance-budget-gate-farmer.md`
against the current tree on 2026-12-30, updated 2027-01-01 after the
remediation landed. This pass re-derives the report from current source and
re-verifies the applicable narrow checks (`bun test` for the performance,
publication-gate, calibration-report, registry-inventory and release-workflow
tests, plus `bunx biome check`).

## Verdict

**Pass — the performance gate is a real publication gate, the provisional tick
budget no longer makes collection red, and the release workflow no longer
throws at the calibration step.**

- `runPerformanceSuite` (budgets) and `runPerformanceProfile` /
  `performanceProfileGate` (committed p95 baseline) still run in
  `scripts/validity-gates.ts#runCollection`, and their verdicts are now also
  persisted into the validity evidence (`performance` section) and consumed by
  `validityReleaseReport` (`src/farmbench/validity/gates.ts:889–916`).
  `evaluatePublicationGate` includes `!performanceFailed` in `allowed`
  (`src/farmbench/validity/publish-gate.ts:242–258`), so a standalone
  `farmbench publish` cannot approve a run with a failing performance section
  and its reason names the failing failures.
- The shipped 50 ms `tick` budget is `provisional: true`, and
  `summarizeBudgetChecks` now treats provisional budgets as advisory: an
  exceeded provisional budget is reported under `advisoryFailures` and does
  not fail `pass`. Non-provisional budget misses still fail the suite.
- The release workflow's calibration step now passes `--evidence-only
  --evidence-out dist/calibration-evidence.json`, which writes the V8 artifact
  and exits 0 so the V8/validity gates own the calibration verdict.
- A measurement failure (or p95 parity failure) blocks the release workflow
  and is named in its result (`blockedBy: "performance"`, `performance`
  failures), rather than surfacing only as a generic `validity-gates` exit.
- The agent-facing `get_validity_status` now publishes the budget family, the
  committed p95 baseline, their explicit label alignment, and the gate policy.
- The docs (`lat.md/validity.md`) describe the two budget/baseline families and
  the two p95 gates accurately, including which one is the release authority.

## Evidence summary

| Check | Result | Evidence class |
|---|---|---|
| Provisional tick budget policy | `tick` 5000 ms is advisory (`advisoryFailures`), `pass:true`; non-provisional miss fails | `source-verified` + unit test |
| Performance in the release report | Failing `performance` section makes `publishable:false` and records both failures; malformed/missing strict section fails closed | `source-verified` + unit test |
| Performance in the publication gate | `evaluatePublicationGate` denies a failing persisted section and reports `performance failed: …`; a passing section alone cannot approve | `source-verified` + unit test (`performance-publication.test.ts`) |
| Release workflow naming | `blockedBy: "performance"` with the suite/parity failures | unit test (`security-release.test.ts`) |
| Calibration release step | `--evidence-only --evidence-out` emits the V8 artifact and exits 0 | unit test (`calibration-report.test.ts`) |
| Agent-facing surface | `get_validity_status.data.performance` exposes budgets, baseline, alignment and policy | unit test (`registry-inventory.test.ts`) |
| Label families aligned | Every budget and baseline label has exactly one alignment row; unaligned labels are rejected | `source-verified` + unit test |
| Calibration blocker accumulation | Missing observations plus unreviewed out-of-band deviations reported together | `source-verified` + unit test (`calibration.test.ts`) |
| Documentation | Budgets/baseline wording and the two p95 gates are stated in `lat.md/validity.md` | `source-verified` |

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [01-orientation.md](01-orientation.md)
- [02-measure.md](02-measure.md)
- [03-per-sample-check.md](03-per-sample-check.md)
- [04-baseline-compare.md](04-baseline-compare.md)
- [05-breach-probe.md](05-breach-probe.md)
- [06-calibration-gate.md](06-calibration-gate.md)
- [07-release-wiring.md](07-release-wiring.md)
- [08-evidence-and-settlement.md](08-evidence-and-settlement.md)

## Method

- Evidence classes: `source-verified` (symbol/file/caller trace), `unit test`
  (narrow `bun test` run), and `runtime-probed` (direct module probe from the
  earlier audit pass). No live model provider was invoked.
- Source anchor: every `src/...ts#symbol`, `scripts/...ts#symbol` and
  `lat.md/...#Heading` cited below was resolved against the current tree.
- Checks were run with Bun 1.5.0 from the repo root.
