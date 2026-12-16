# Stage 3 - Per-sample check

## Does `checkBudget` compare warmup/median elapsed time against each budget and set `pass`?

**Yes (source-verified).**

- `measureBudget` (performance.ts:91-105) calls `fn()` once to warm up, once
  untimed, then takes `samples` (default 4) timed calls and budgets the
  **median** through `checkBudget`.
- `medianElapsed` (124-132) sorts and takes the middle (or the rounded mean of
  the two middles), rounding up to whole milliseconds.
- `checkBudget` (66-82) looks up the label in `PERFORMANCE_BUDGETS` (throws
  `RangeError` for an unknown label), rejects non-finite/negative elapsed, and
  returns `{label, elapsedMs, maxMs, pass: elapsedMs <= maxMs}`.
- `measureBudgetAsync` (108-122) is the async twin.
- `summarizeBudgetChecks` (135-147) returns `pass: checks.every(...)` and the
  failure strings.

## Notes

- The median of four is robust to a single GC pause but not to a slow machine;
  there is no per-machine normalization.
- `tick` measures `endPhase` only (run built outside the window), which is the
  documented intent (167-169).
- A zero-sample call (`samples: 0`) is clamped to at least one timed call
  (`Math.max(1, samples)`, line 99).
