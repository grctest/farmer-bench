# Stage 3 — Budget coverage

Verdict: partial. Evidence: source-verified + runtime-probed.

`PERFORMANCE_BUDGETS:34-49` covers six engine/provider labels; `PERFORMANCE_BASELINE.expectedP95Ms:529-537` covers seven including grid/persistence/archive. Only `provider_day` overlaps. `checkBudget('grid_night_close',101)` → `RangeError: unknown performance budget: grid_night_close`; `checkBudget('phase_commit',10)` likewise.

`runPerformanceSuite:154-192` (called by `runSelfCheck:277`) measures only the six budget labels. The 7-label profiler now runs too, and `comparePerformanceProfile` gates `pass`, so the realism-heavy cases are observed but not budget-checked (R17-F1).

Unlabelled cases are skipped rather than invented (`comparePerformanceProfile:552-556`) — correct policy, but unobservable because no `skippedLabels` is emitted (R17-F5).
