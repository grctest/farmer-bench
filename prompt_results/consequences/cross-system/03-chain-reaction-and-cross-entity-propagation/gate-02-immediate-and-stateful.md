# Gate 2 — Immediate and stateful

The first effect changes a persisted health, quality, condition, capacity, water, or liability field.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Origin action via public tools | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Registration/availability predicate | Origin tools available in phase | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | Handlers stamp the origin record | `src/farmbench/runner/dispatcher.ts#invokeTool` |
| Engine mutation | Wet intake stamps hours and moisture on the lot | `src/farmbench/engine/bin-entry.ts#wetHoldingHours` |
| Scheduler/Night caller | Disease and tank ticks run nightly | `src/farmbench/engine/dairy-operations.ts#dairyTankTick` |
| Persisted state | Disease, quarantine, wet-hours, wear, field water | `src/farmbench/engine/state/herd-state.ts#HerdState` |
| Observation/alert | Origin severity disclosed with ids | `src/farmbench/engine/observe-alerts.ts#herdDecisionProjection` |
| Recovery action | Paid break available at origin | `src/farmbench/engine/drying.ts#dryGrainLot` |
| Buyer/disposal gate | Origin truth already gates sale | `src/farmbench/engine/food-safety.ts#lotConsumptionBlock` |
| Ledger/NAV settlement | Origin loss posts once | `src/farmbench/engine/advanced-reproduction.ts#postLedgerEntry` |

Verdict: **Partially functional**
Evidence class: source-verified
