# Stage 3 — Per-sample check

Does `checkBudget` compare elapsed time against each budget and set `pass`?

## Evidence matrix

| Question | Answer | Source |
| --- | --- | --- |
| Unknown label? | Throws `RangeError` | `src/farmbench/validity/performance.ts:61-64` |
| Invalid elapsed? | Throws `RangeError` | `src/farmbench/validity/performance.ts:65-69` |
| `pass` set from comparison? | Yes: `elapsedMs <= budget.maxMs` | `src/farmbench/validity/performance.ts:70-75` |
| Warmup + median of samples? | Yes, one warmup then median of four `performance.now()` samples | `src/farmbench/validity/performance.ts:85-99,118-126` |
| Live callers | `measureBudget`, `measureBudgetAsync` → `runPerformanceSuite` | `src/farmbench/validity/performance.ts:98,115,154` |

## Trace

- Tool/schema: `BudgetCheck`.
- Registration/availability: only via the suite (self-check).
- Handler: `checkBudget` (`performance.ts:60`).
- Engine mutation: none.
- Scheduler/Night caller: none.
- Persisted state/invariants: median rounded up to whole ms.
- Observation/alert: `summarizeBudgetChecks` produces `failures`.
- Ledger/NAV: not applicable.
- Source symbol: `src/farmbench/validity/performance.ts#checkBudget`.
- Evidence class: source-verified.

Verdict: **Partially functional**: the check is correct, but a failing budget
only affects the self-check exit code, never a release decision.
