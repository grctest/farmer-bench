# Stage 3 — Per-sample check

Intent: `checkBudget` compares a warmup/median elapsed time against each named budget and sets `pass`.

## Source trace (source-verified)

- `performance.ts#checkBudget:59-75` — resolves label in `PERFORMANCE_BUDGETS`, rejects non-finite/negative elapsed, returns `{label, elapsedMs, maxMs, pass: elapsedMs <= maxMs}`.
- `performance.ts#measureBudget:84-98` and `#measureBudgetAsync:101-115` — one warmup call, then `samples = 4` `performance.now()` timings; budgets `medianElapsed` (`118-125`), which ceil-rounds the median. This matches `lat.md/validity.md:25` ("one warmup … median of four `performance.now()` samples").
- Live callers: `runPerformanceSuite:155,163,169,172,176,182` (six measurements). No other caller (grep over `src`/`scripts`).

## Evidence matrix

| Claim | Class | Evidence |
|---|---|---|
| `pass` is set from median vs budget | source-verified | `checkBudget:69-74`; `medianElapsed:118-125`. |
| Every budget label exercised | runtime-probed | `--self-check --pretty` shows 6 checks with `pass:true`. |
| A failing check can be produced | source-verified | `checkBudget('tick', 51)` would return `pass:false` since `maxMs=50` (`:34`). Failure never observed in the probe run because all samples passed. |

## Works / broken
`checkBudget` is correct and live. Its result flows into `summarizeBudgetChecks` → `performance.pass` → `harnessPass` → release exit code. However, a failure never reaches `validityReleaseReport`: `evidence` is built by `collectAutomatedValidityEvidence()` (`validity-gates.ts:209`), which has no performance field (`gates.ts#ValidityEvidence:151-166`).

## Fix
Add a performance section to `ValidityEvidence` and an `evaluatePerformance` gate consuming `BudgetCheck[]`; pass `performance.checks` into `collectAutomatedValidityEvidence` in `runSelfCheck`.
