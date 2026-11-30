# Gate 1 — Triggerable and reachable

A public care, milk, service, harvest, or Night path can genuinely skip the action; advisory task lists alone do not count.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Feed, water, milking, service, harvest tools registered; skipping needs no tool | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Registration/availability predicate | Omission is reachable precisely because chores are optional calls | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | Dispatcher runs only invoked tools; skipped chores run nothing | `src/farmbench/runner/dispatcher.ts#invokeTool` |
| Engine mutation | Care recording is the live path that omission bypasses | `src/farmbench/engine/care.ts#recordCareTask` |
| Scheduler/Night caller | Night herd, dairy, machinery, and waste passes run regardless | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`, `src/farmbench/engine/scheduler/index.ts#runScheduler` |
| Persisted state | Last-done ages and missed-session counters persist the skip | `src/farmbench/engine/state/herd-state.ts#HerdState` |
| Observation/alert | Named deadlines list what was skipped | `src/farmbench/engine/observe-alerts.ts#namedDeadlines` |
| Recovery action | Same chore tools remain available afterward | `src/farmbench/engine/care.ts#recordCareTask` |
| Buyer/disposal gate | Skipped care degrades what buyers later gate | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` |
| Ledger/NAV settlement | Consequences of the skip settle once | `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: **Partially functional**
Evidence class: source-verified
