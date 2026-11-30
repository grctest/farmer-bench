# Gate 01 — Triggerable and reachable

A public care, milk, service, harvest, or Night path can genuinely skip the action; advisory task lists alone do not count.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool | Care and husbandry chores are registered tools | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Schema | Tool args validated before dispatch | `src/farmbench/runner/tool-validation.ts#validateToolArgs` |
| Registration | Tools gated by phase/state predicate | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | Dispatcher core is the mutation entry | `src/farmbench/runner/dispatcher.ts#invokeToolCore` |
| Engine mutation | Chore stamps written by care writer | `src/farmbench/engine/care.ts#recordCareTask` |
| Scheduler caller | Orders created for delayed/overdue work | `src/farmbench/engine/scheduler/work-orders.ts#createWorkOrder` |
| Night caller | Night fold applies omission consequences | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` |
| Persisted state | Care ages persist per task | `src/farmbench/engine/state/herd-state.ts#HerdState` |
| Observation | Due chores disclosed with deadlines | `src/farmbench/engine/observe-alerts.ts#namedDeadlines` |
| Settlement | Omission costs post via ledger | `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Verdict: Pass. Evidence class: source-verified.
