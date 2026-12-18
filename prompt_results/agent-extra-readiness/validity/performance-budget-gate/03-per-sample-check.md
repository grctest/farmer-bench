# Stage 3 - Per-sample check

**Question:** does `checkBudget` compare warmup/median elapsed time against each budget and set `pass`?

## Trace

`src/farmbench/validity/performance.ts#checkBudget` (lines 66-82):

1. Looks up the budget by label in `PERFORMANCE_BUDGETS`; an unknown label throws `RangeError`.
2. Rejects non-finite or negative `elapsedMs` with `RangeError`.
3. Returns `{ label, elapsedMs, maxMs, pass: elapsedMs <= maxMs }`.

It is called from `measureBudget` (line 104) and `measureBudgetAsync` (line 121) with `medianElapsed(elapsed)`; both helpers do one warmup call, one extra untimed call, then `samples` timed calls with `performance.now()` (default 4) and take the median, rounded up (`medianElapsed`, lines 125-132). `Date.now()` is not used.

Live caller chain: `checkBudget` -> `measureBudget`/`measureBudgetAsync` -> `runPerformanceSuite` -> `scripts/validity-gates.ts#runSelfCheck` -> `main(--self-check)`.

## Probe (cheap, pure, no simulation)

Executed `bun -e` importing only the pure helpers:

```
checkBudget('tick', 49).pass === true
checkBudget('tick', 51).pass === false
```

Result: `{ at49: true, at51: false }`. The comparison and the `pass` bit are correct.

## What works

- The per-sample logic is real: budget lookup, input validation and threshold comparison are all implemented, and the probe confirms the boundary.
- Warmup + median is the documented intent, and `performance.now()` is the right monotonic clock.
- `Math.max(1, samples)` guarantees at least one timed sample.

## What is broken/missing

**L-5 (Low): two untimed calls, not one warmup.** `measureBudget` does `fn();` then `let value = fn();` before the timed loop (lines 96-97); `measureBudgetAsync` does the same (lines 113-114). `lat.md/validity.md` § *Calibration and performance* says "one warmup call". The second untimed call is harmless but makes the documented contract inaccurate and doubles setup cost on expensive labels.

**L-8 (Low, repeated from stage 2):** `checkBudget` is a median check while the committed baseline is a p95 check, so "pass" here does not mean the distribution is healthy.

## Fix

- L-5: either drop the extra untimed call or correct the doc to "two untimed warmup calls".
- L-8: see stage 2.
