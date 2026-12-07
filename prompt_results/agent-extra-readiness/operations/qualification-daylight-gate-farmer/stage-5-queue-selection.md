# Stage 5 - Queue selection

Does `selectNextQueuedOrder` pick the next eligible order instead of skipping it?

## Evidence matrix

| Dimension | Result |
|---|---|
| Tool/schema | Internal scheduler function. |
| Registration/availability | Exported from `src/farmbench/engine/scheduler/work-orders.ts:1647`. |
| Handler | Filters `queued`; if the longest-waiting order has waited `STARVATION_WAIT_TICKS` (40) returns it; otherwise returns the longest-waiting order in the top priority + enterprise bucket, else the sorted head (`src/farmbench/engine/scheduler/work-orders.ts:1638-1669`). |
| Engine mutation | None; pure selection. |
| Scheduler/Night caller | Queued dispatch loop (`src/farmbench/engine/scheduler/index.ts:1147-1152`). |
| Persisted state/invariants | Reads `priority`, `createdTick`, `enterpriseId`/`fieldId`, `id`. |
| Observation/alert | None. |
| Ledger/NAV | None. |
| Source symbol | `src/farmbench/engine/scheduler/work-orders.ts#selectNextQueuedOrder`; `#longestWaitingQueued`. |
| Evidence class | source-verified. |

## Trace

The selector never skips an eligible order silently. If the selected order turns out ineligible for machine/operator reasons, the dispatch loop removes it from `pendingQueued` and asks the selector again, so the next candidate gets a turn (`src/farmbench/engine/scheduler/index.ts:1147-1289`). The 40-tick starvation override prevents a continuously fed higher-priority enterprise from starving the rest, while strict priority still wins before that threshold. Selection is deterministic (priority, then urgency comparator, then id).

This stage is functional.
