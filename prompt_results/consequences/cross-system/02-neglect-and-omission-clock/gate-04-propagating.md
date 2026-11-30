# Gate 4 — Propagating

Neglect reaches cohorts, lots, shared equipment, fields, buyers, and liabilities through real coupling paths.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Movement, sale, shared-machine tools carry the neglect | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Registration/availability predicate | Spread needs no extra permission | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | Handlers stamp degraded provenance onward | `src/farmbench/engine/livestock-movements.ts#movementEvasionFromHerd` |
| Engine mutation | Shared capacity shrinks as machines degrade | `src/farmbench/engine/herd-work.ts#capacityResourcesForState` |
| Scheduler/Night caller | Paused orders and overdue bumps cascade to fields | `src/farmbench/engine/scheduler/index.ts#runScheduler` |
| Persisted state | Nutrition flags, lot provenance, field water stress | `src/farmbench/engine/state/storage-state.ts#InventoryLotState` |
| Observation/alert | Enabling-tool notices name the degraded path | `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` |
| Recovery action | Treatment, service, repair scoped per entity | `src/farmbench/engine/herd-health-programme.ts#recordTreatment` |
| Buyer/disposal gate | Butcher and processor refuse the same degraded truth | `src/farmbench/engine/food-safety.ts#lotConsumptionBlock` |
| Ledger/NAV settlement | Standing, lien, and NAV absorb the loss once | `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: **Partially functional**
Evidence class: source-verified
