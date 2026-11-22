# Stage 3 — Per-sample check

**Question.** Does `checkBudget` compare warmup/median elapsed time against each budget and set `pass`?

## Code trace

`src/farmbench/validity/performance.ts#checkBudget` (lines 59-75) looks up the label in `PERFORMANCE_BUDGETS`, validates `elapsedMs`, and returns `{label, elapsedMs, maxMs, pass: elapsedMs <= budget.maxMs}`. `measureBudget` (84-98) and `measureBudgetAsync` (101-115) perform one untimed warmup call plus `samples` (default 4) timed calls and pass `medianElapsed(...)` (117-125) into `checkBudget`. `summarizeBudgetChecks` (128-140) aggregates `pass = checks.every(...)` and a `failures` string array.

Live-caller chain for `checkBudget`: `performance.ts#measureBudget`/`#measureBudgetAsync` → `performance.ts#runPerformanceSuite` → `scripts/validity-gates.ts#runSelfCheck` (`validity-gates.ts:173`) → `main` (`validity-gates.ts:71-75`). No other production caller exists (repo-wide grep over `src/` and `scripts/`).

## Probe (real execution)

```
checkBudget('tick', 5)    -> {"label":"tick","elapsedMs":5,"maxMs":50,"pass":true}
checkBudget('tick', 5000) -> {"label":"tick","elapsedMs":5000,"maxMs":50,"pass":false}
summarizeBudgetChecks([bad]) -> {"pass":false,"failures":["tick: 5000ms > 50ms"]}
```

The per-sample mechanism is correct and observable: a failing budget produces `pass:false` and a human-readable failure string.

## Broken / missing for an agent

- The failing `BudgetCheck` is terminal only inside `selfCheck.performance`. `runSelfCheck` sets `pass = ... && performance.pass` (`validity-gates.ts:192`), so the script exits 1 — but the release decision `validityReleaseReport(evidence)` at line 175 is computed from `collectAutomatedValidityEvidence()`, which has **no performance field** (see `src/farmbench/validity/evidence.ts#collectAutomatedValidityEvidence`, lines 109-137, and stage 8). The failure cannot flip a V1–V9 gate.
- No tool surfaces a budget failure to the playing agent; the only observer is the operator running the CLI script.

## Fix

- Add the failing `BudgetCheck` rows to `ValidityEvidence` as a new section (e.g. `v10?: {checks: readonly BudgetCheck[]}`), and add a `V10` gate in `src/farmbench/validity/gates.ts#evaluateValidityGates` that fails when any check has `pass:false` (mirror `evaluateCalibration`'s fail-closed shape at `gates.ts:432-466`).
- Have `runSelfCheck` build its `evidence` with that section (`evidence: {...collectAutomatedValidityEvidence(), v10: {checks: performance.checks}}`) so `release.publishable` actually depends on the budget result.
