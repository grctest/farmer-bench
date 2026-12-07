# Stage 7: Visible degradation

Is the cap fallback observable to the agent through state or observation, not only an internal log?

Verdict: **Partially functional.**

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Partial | Effect `WORK_ORDER_MASK_FALLBACK` (`scheduler/index.ts:1043-1049`); `WORK_ORDER_MASK_FALLBACK_NOTE` (`work-orders.ts:887`). |
| Reachable | Yes | Every cap hit. |
| Executed | Yes | Pushed to the tick effect list. |
| Effective | Partial | Not included in `get_grid_status`; the agent sees it only if effects surface as notices/transcript. |
| Observable/recoverable | Partial | `get_work_orders` shows `doneRuns` (permille), from which a fallback can be inferred. |
| Settled/durable | Partial | `order.coverage.doneRuns` persisted. |
| Repeatable/economical | Yes | Idempotent. |

## Per-stage trace

- Tool/schema: `get_work_orders`, `get_grid_status`.
- Registration/availability: effect stream.
- Handler: `noteMaskFallback` (`work-orders.ts:895-901`).
- Engine mutation: none beyond `doneRuns`.
- Scheduler/Night caller: `scheduler/index.ts:1038-1052`.
- Persisted state/invariants: `WorkOrderCoverage`.
- Observation/alert: effect code `WORK_ORDER_MASK_FALLBACK`; grid tool shows active orders and dirty zones (`grid.ts:196-230`) but no `maskFallback` flag.
- Ledger/NAV: none.
- Source symbol: `engine/scheduler/index.ts#runScheduler`.
- Evidence class: source-verified.

The note is routed to the live effect stream rather than being test-only, which is an improvement over the documented past. But the dedicated grid observation does not report it, so the agent must inspect permille-shaped `doneRuns` to infer the degradation.
