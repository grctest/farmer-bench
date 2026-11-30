# Gate 01 — Triggerable and reachable

A public tool, work order, or Night path creates the local failure; narrative adjacency does not count.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool | Husbandry and purchase tools registered | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Schema | Args validated before dispatch | `src/farmbench/runner/tool-validation.ts#validateToolArgs` |
| Registration | Phase-gated availability predicate | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | Dispatcher core entry | `src/farmbench/runner/dispatcher.ts#invokeToolCore` |
| Engine mutation | Herd tick folds origin failure | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` |
| Scheduler caller | Orders queue the downstream work | `src/farmbench/engine/scheduler/work-orders.ts#createWorkOrder` |
| Persisted state | Episode carrier stamped at origin | `src/farmbench/engine/state/foundation-seams.ts#HealthEpisodeState` |
| Observation | Origin alert names cause and ids | `src/farmbench/engine/observe-alerts.ts#herdDecisionProjection` |
| Buyer gate | Origin truth visible to sale gate | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` |
| Settlement | Origin loss posts via ledger | `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Verdict: Pass. Evidence class: source-verified.
