# 03 — Per-sample check

## Scope

Does `checkBudget` compare warmup/median elapsed time against each budget and
set `pass`?

## Source trace

- `checkBudget(label, elapsedMs)` (`src/farmbench/validity/performance.ts:77`)
  looks up the label in `PERFORMANCE_BUDGETS`, rejects unknown labels and
  non-finite/negative times, and returns
  `pass: elapsedMs <= budget.maxMs` plus `provisional` when the budget is
  marked provisional.
- `checkBudget` itself does not do warmup or median; those live in
  `measureBudget` (`:103`) and `measureBudgetAsync` (`:120`):
  1. one warmup call,
  2. one extra untimed call,
  3. four timed calls via `performance.now()`,
  4. `medianElapsed(...)` rounding up to whole ms,
  5. `checkBudget(label, median)`.
- `summarizeBudgetChecks` (`:147`) computes
  `pass = checks.every(c => c.pass)` and the failure strings.
- `runPerformanceSuite` (`:172`) returns `pass` from that summary.

## Runtime probe

```json
{
  "ok":   { "label": "tick",    "elapsedMs": 10, "maxMs": 50, "pass": true,  "provisional": true },
  "fail": { "label": "tick",    "elapsedMs": 51, "maxMs": 50, "pass": false, "provisional": true },
  "scoring": { "label": "scoring", "elapsedMs": 51, "maxMs": 50, "pass": false }
}
```

The per-sample comparison is correct: median warmup/elapsed ms is compared to
the label budget and `pass` flips at the boundary.

## Caveat

`provisional: true` is carried on the `tick` result but is **not** honoured in
`pass` or in `summarizeBudgetChecks`. A provisional budget therefore still makes
the suite and collection fail (see F-01). There is no per-label warmup count or
per-label p95 recorded by the budget suite; `warmupSamples` is only a
profile-level field on `PerformanceProfile`.

## Status

- Evidence class: `runtime-probed` + `source-verified`
- Outcome: **correct per-sample comparison; provisional flag is informational
  only and does not relax the gate.**
