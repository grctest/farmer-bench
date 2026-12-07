# Stage 6: Cell cap

Does pushing total cells past `WORK_ORDER_MASK_CELL_CAP` (100000) make `coverageGridForOrder` return `null` while the advance path logs a cell-count fallback note?

**Verdict: Partially functional.** The 100,000-cell boundary is enforced and noted, but `cellM = 1` does cross the cap on realistic fields, and an unsupported `cellM` falls back silently.

| Trace field | Evidence |
|---|---|
| Tool/schema | `WORK_ORDER_MASK_CELL_CAP = 100_000` (`work-orders.ts:875`), `MAX_COVERAGE_COLS` (`work-orders.ts:883-885`) |
| Registration/availability | `coverageGridForOrder` (`work-orders.ts:911-959`) |
| Handler | grid cap check `grid.cells > WORK_ORDER_MASK_CELL_CAP → null` (`work-orders.ts:956-958`); advance branch `work-orders.ts:1263-1272` |
| Engine mutation | `doneRuns = permilleBandsForProgress(...)` when the grid is null |
| Scheduler/Night caller | `advanceWorkOrder` in the scheduler advance loop |
| Persisted state/invariants | permille bands are valid runs (`r0 = zone index`, `c1 ≤ 100`) |
| Observation/alert | note fires only when `cells > cap`; no note for invalid `cellM` |
| Ledger/NAV | none |
| Source symbol | `src/farmbench/engine/scheduler/work-orders.ts#coverageGridForOrder` |
| Evidence class | source-verified |

Boundary arithmetic:
- Cells = `acres * 4046.8564224 / cellM²`. At `cellM = 1`, 100,000 cells ≈ 24.71 acres. So any field larger than ~24.7 acres exceeds the cap at 1 m and falls back. The prompt's expectation that "`cellM = 1` alone does not trigger fallback" is false for realistic field sizes (FB-05-02, Medium). At `cellM = 5` the threshold is ~618 acres and at 10 m ~2,472 acres, so 5/10 m normally keep the mask path.
- `createWorkOrder` accepts any `cellM` (`work-orders.ts:619`) with no membership check. For `cellM` outside {1,5,10}, `coverageGridForOrder` returns `null` at `work-orders.ts:931`, and the else branch computes `cells` from that `cellM`: it only notes when `cells > cap` (`work-orders.ts:1267-1270`). For a small field with `cellM = 3`, no note is emitted and the agent gets permille bands with no explanation (FB-05-03, Medium).
- `scheduler.md:33` says columns exceeding `MAX_COVERAGE_COLS = 100000` force the fast path, but `MAX_COVERAGE_COLS = floor(sqrt(100000)) = 316` and `coverageGridForOrder` never reads it (FB-05-04, Low).
