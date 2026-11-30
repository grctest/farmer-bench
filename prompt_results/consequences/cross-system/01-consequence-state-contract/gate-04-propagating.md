# Gate 4 — Propagating

The cause reaches another entity only through a real persisted coupling field and a live reader.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Movement, sale, storage tools carry source ids | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Registration/availability predicate | Availability does not block id-carried spread | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | Handlers stamp origin ids on lots and movements | `src/farmbench/engine/livestock-movements.ts#movementEvasionFromHerd` |
| Engine mutation | Health episodes and lot provenance written at source | `src/farmbench/engine/state/foundation-seams.ts#HealthEpisodeState` |
| Scheduler/Night caller | Disease advance and mortality run on Night | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`, `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality` |
| Persisted state | Source herd/origin ids on lots; movements on herds | `src/farmbench/engine/state/storage-state.ts#InventoryLotState`, `src/farmbench/engine/state/herd-state.ts#HerdState` |
| Observation/alert | Projections resolve neighbours via persisted ids | `src/farmbench/engine/observe-alerts.ts#herdDecisionProjection` |
| Recovery action | Treatment scoped to episode/herd | `src/farmbench/engine/herd-health-programme.ts#recordTreatment` |
| Buyer/disposal gate | Same provenance read at every outlet | `src/farmbench/engine/food-safety.ts#lotConsumptionBlock` |
| Ledger/NAV settlement | Spread losses post once to ledger/NAV | `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: **Partially functional**
Evidence class: source-verified
