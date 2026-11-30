# Gate 01 — Triggerable and reachable

A public tool, work order, or Night path can create the failure; a prose scenario or unused seam does not count.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool | Care, milking, harvest, service chores are registered tools | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Schema | Tool args validated and normalized before dispatch | `src/farmbench/runner/tool-validation.ts#validateToolArgs` |
| Registration | Tools gated by phase/state availability predicate | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | Dispatcher invokes handler through core path | `src/farmbench/runner/dispatcher.ts#invokeToolCore` |
| Engine mutation | Care task stamps writer reachable from handlers | `src/farmbench/engine/care.ts#recordCareTask` |
| Scheduler caller | Work orders created and advanced by scheduler | `src/farmbench/engine/scheduler/work-orders.ts#createWorkOrder` |
| Night caller | Herd Night fold advances neglect and mortality debt | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` |
| Persisted state | Health episode carrier stamped at source | `src/farmbench/engine/state/foundation-seams.ts#HealthEpisodeState` |
| Observation | Due-work and deadline alerts disclose the omission | `src/farmbench/engine/observe-alerts.ts#namedDeadlines` |
| Settlement | Ledger posts the cost or loss consequence | `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Verdict: Pass. Evidence class: source-verified.
