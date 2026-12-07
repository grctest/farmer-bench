# Stage 2: Coverage truth

Does rasterizing a half-field pass mark only worked cells, and is that mask carried into the application rather than discarded?

Verdict: **Partially functional.**

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `rasterizePasses` (`coverage.ts:38`), `rasterizeOrderCoverage` (`work-orders.ts:989`). |
| Reachable | Yes | `advanceWorkOrder` (`work-orders.ts:1234`). |
| Executed | Yes | Every advance on a zoned order with a coverage grid. |
| Effective | Partial | The mask is derived and cross-checked, but `doneAcres` remains authoritative; the mask is not used to scope the deposit. |
| Observable/recoverable | Partial | `doneRuns` persisted on `order.coverage` (`work-orders.ts:1275-1291`). |
| Settled/durable | Yes | Persisted on the order. |
| Repeatable/economical | Yes | Recomputed deterministically from progress. |

## Per-stage trace

- Tool/schema: zoned work order.
- Registration/availability: `WorkOrderCoverage` (`work-orders.ts:402-408`).
- Handler: `rasterizeOrderCoverage` marks worked prefix per zone column slice (`work-orders.ts:989-1023`).
- Engine mutation: `doneRuns` and `zoneProgress` (`work-orders.ts:1275-1291`).
- Scheduler/Night caller: `scheduler/index.ts:1039-1052`.
- Persisted state/invariants: `assertCoverageInvariants` (`work-orders.ts:1292`).
- Observation/alert: coverage view.
- Ledger/NAV: none directly.
- Source symbol: `engine/scheduler/work-orders.ts#rasterizeOrderCoverage`.
- Evidence class: source-verified.

## Where it is discarded

`order.coverage.dirtyChunks` is only persisted when `persistCoverageDirtyChunks` is set or a caller passes the coverage flag (`work-orders.ts:1203-1209`). The scheduler's `advanceWorkOrder` call passes only `onNote` (`scheduler/index.ts:1038-1050`), so `dirtyChunks` is normally absent. The grid tick then marks every chunk dirty when a worked order has no coverage dirty chunks (`grid-tick.ts:1191-1206`). The worked-cell mask therefore does not localise the grid update by default.
