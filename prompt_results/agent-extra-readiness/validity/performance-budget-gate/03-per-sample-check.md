# Stage 3 — Per-sample check

Verdict: works. Evidence: source-verified + runtime-probed.

`performance.ts#checkBudget:60-76` resolves a label from `PERFORMANCE_BUDGETS`, rejects non-finite/negative elapsed values, and sets `pass = elapsedMs <= maxMs`. `measureBudget` warms up once then budgets `medianElapsed` of four samples (`118-126`); `summarizeBudgetChecks:129-141` produces `pass` plus exact `label: elapsed > max` failure strings.

Live caller chain: `runPerformanceSuite:154` → `measureBudget*`/`checkBudget` → `scripts/validity-gates.ts#runSelfCheck:277` → `harnessPass:301-308` → `pass:327` → process exit `main:99-100`.

Probe: `performance.pass=true`, `failures=[]`. A sampled overrun is reachable: injecting `elapsedMs > maxMs` yields `pass:false` and a named failure string, and flips `--self-check` exit to 1.

Limitation: only the six budget labels are checkable; `checkBudget('grid_night_close', 101)` throws `RangeError` (P14-F3).
