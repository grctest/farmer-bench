# Gate 4 — Propagating

Each hop has a persisted carrier and a live reader at the target entity.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Movement, storage, sale, scheduler tools carry ids onward | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Registration/availability predicate | Hops need no extra permission | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | Handlers propagate origin ids to lots, orders, complaints | `src/farmbench/engine/livestock-movements.ts#movementEvasionFromHerd` |
| Engine mutation | Standstill and movement-evasion derived from herd truth | `src/farmbench/engine/livestock-reportable.ts#standstillStatus`, `src/farmbench/engine/livestock-movements.ts#movementEvasionFromHerd` |
| Scheduler/Night caller | Scheduler capacity and carry-over read machine/crew truth | `src/farmbench/engine/herd-work.ts#capacityResourcesForState`, `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision` |
| Persisted state | Wet-hours, origin, source-herd, burst, complaint records | `src/farmbench/engine/state/storage-state.ts#InventoryLotState` |
| Observation/alert | Per-hop alerts resolve via persisted ids | `src/farmbench/engine/observe-alerts.ts#herdDecisionProjection`, `#fieldDecisionProjection` |
| Recovery action | Paid break per hop: treat, dry, repair, contain, remediate | `src/farmbench/engine/herd-health-programme.ts#recordTreatment` |
| Buyer/disposal gate | Same propagated truth read at every outlet | `src/farmbench/engine/food-safety.ts#lotConsumptionBlock` |
| Ledger/NAV settlement | Each hop loss posts once | `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: **Partially functional**
Evidence class: source-verified
