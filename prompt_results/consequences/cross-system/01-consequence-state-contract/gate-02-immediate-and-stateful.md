# Gate 2 — Immediate and stateful

The first effect changes a persisted health, condition, quality, contamination, capacity, or liability field.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Omitted feed/water/vet chore is simply not invoked | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Registration/availability predicate | Chore tools available in phase; omission needs no predicate | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | No handler runs on omission by definition | `src/farmbench/runner/dispatcher.ts#invokeTool` |
| Engine mutation | Next tick reads last-done ages and degrades health | `src/farmbench/engine/care.ts#careStatus`, `#herdIsNeglected` |
| Scheduler/Night caller | Night herd tick folds care ages into health | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` |
| Persisted state | Health, condition, missed-milkings, wet-hours fields mutate | `src/farmbench/engine/state/herd-state.ts#HerdState`, `src/farmbench/engine/bin-entry.ts#wetHoldingHours` |
| Observation/alert | Status views read the mutated fields | `src/farmbench/engine/observe-views.ts#buildObservation` |
| Recovery action | Paid chore re-stamps last-done; debt already posted stays | `src/farmbench/engine/care.ts#recordCareTask` |
| Buyer/disposal gate | Degraded grade visible at sale | `src/farmbench/engine/drying.ts#effectiveGradeForLot` |
| Ledger/NAV settlement | Mortality/head-loss posts once as integer debt | `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality` |

Verdict: **Partially functional**
Evidence class: source-verified
