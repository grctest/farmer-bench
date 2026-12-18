# Baseline recompute audit

Lens: **baselines are re-run from committed seeds, not trusted as supplied evidence.**
Prompt: `prompts/extra-prompts/validity/06-baseline-recompute-farmer.md`
Repo: `/workspace/farmer-bench`
Mode: static audit only. No tests, benchmarks or season simulations were run (operator compute
constraint); every finding cites a file/symbol pair with its live-caller chain instead of a probe.

## Documents

| Stage | Document |
|---|---|
| 1 Orientation | [01-orientation.md](01-orientation.md) |
| 2 Input parse | [02-input-parse.md](02-input-parse.md) |
| 3 Committed-seed rerun | [03-committed-seed-rerun.md](03-committed-seed-rerun.md) |
| 4 Hash check | [04-hash-check.md](04-hash-check.md) |
| 5 NAV check | [05-nav-check.md](05-nav-check.md) |
| 6 Trust probe | [06-trust-probe.md](06-trust-probe.md) |
| 7 Release decision | [07-release-decision.md](07-release-decision.md) |
| 8 Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) |

## Verdict

The recompute wiring is real: `src/farmbench/validity/baselines.ts#evaluateRecomputedBaselineReleaseGate`
re-runs each operator baseline and the survivalist heuristic through
`src/farmbench/runner/lifecycle-drivers.ts#runLifecycleDriver`, then compares NAV, finalHash and
outcome before applying beatability. But the slice does not work end-to-end:

- `src/farmbench/validity/baselines.ts#COMMITTED_BASELINE_GATE_INPUT` is self-contradictory
  (`survivalistNavBySeed['1']` = 15,075,711c is **below** the committed `cash_out` NAV of
  17,243,161c), so the committed gate is guaranteed to fail and the release workflow's validity
  step can never pass.
- The baseline gate is not part of the publication gate: `farmbench publish`
  (`src/farmbench/validity/publish-gate.ts#evaluatePublicationGate`) has no baseline input, and
  `scripts/validity-gates.ts#runCollection` keeps `baselineGate` out of its `publishable` verdict.
- V5 (`src/farmbench/validity/gates.ts#evaluateReference`) accepts a caller-supplied NAV as long
  as it is finite and the horizon is 1,460 ticks; the one helper that could compare the committed
  365-day reference artifact
  (`src/farmbench/validity/reference-sample.ts#collectPartialReferenceEvidence`) has no caller.
- `scripts/check-reference-year.ts` requires a profit line in the root `README.md` that is not
  there, so `reference:check` (in `bun run check` and the release sequence) also fails.

## Finding counts

| Severity | Count |
|---|---|
| Critical | 1 |
| High | 4 |
| Medium | 5 |
| Low | 7 |

See [findings-and-fixes.md](findings-and-fixes.md) for ids, exact locations and fixes.

## Sources read

Only the allowed scope: every non-test `lat.md` doc (not `plans/`, `deferred/`, `lat.md/tests/**`
or `lat.md/.cache/**`) plus the root `README.md`. The most load-bearing were
`lat.md/validity-evidence.md#Baselines`, `lat.md/validity.md#Publication gates`,
`lat.md/scripts-and-tooling.md`, `lat.md/operator-dashboard.md#Server evidence` and
`lat.md/scoring.md#NAV and counterfactual evidence`.

Code read: `src/farmbench/validity/baselines.ts`, `gates.ts`, `evidence.ts`, `publish-gate.ts`,
`reference-sample.ts`, `src/farmbench/public/ops-validity.ts`, `src/farmbench/api-manifest.json`,
`src/farmbench/cli.ts`, `scripts/validity-gates.ts`, `scripts/release.ts`,
`scripts/release-check.ts`, `scripts/check-reference-year.ts`, `scripts/reference-year.ts`,
`scripts/reference-year-common.ts`, `scripts/baseline-emit.ts`,
`src/_elysia/app/src/{baseline-evidence,validity-summary,lens-evidence}.ts`,
`src/_elysia/app/src/routes/runs.ts`, `docs/reference/scripted-year-baseline.json` and the
baseline/validity tests.
