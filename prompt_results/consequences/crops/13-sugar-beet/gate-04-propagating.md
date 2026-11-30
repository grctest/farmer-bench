# Gate 4 — Propagating (sugar beet)

Frost, rot, high-tare and rejected-grade effects reach clamp neighbours, follower fields and cash through real callers.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Harvest, store and multi-lot sale orders move affected lots through public verbs. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Registration/availability predicate | No predicate quarantines a degraded lot from its neighbours or buyers. | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | `invokeTool` routes store/sale calls holding multiple lot ids. | `src/farmbench/runner/dispatcher.ts#invokeTool` |
| Engine mutation | Nightly regrading applies per-lot; rotation pathogen pressure propagates to follower crops; tare shrink via overlay. | `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality`, `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure`, `src/farmbench/engine/crop-quality.ts#harvestQualityOverlay` |
| Scheduler/Night caller | `createAgronomySystem` and the storage Night pass spread frost/rot across held lots each tick. | `src/farmbench/engine/agronomy.ts#createAgronomySystem` |
| Persisted state | Each clamp lot keeps its own `storageQuality`; field history records the beet year for the 3-year rotation. | `src/farmbench/engine/crop-quality.ts#rootHoldingWindowStatus` |
| Observation/alert | Per-lot holding alerts identify which clamp lots breached the window. | `src/farmbench/engine/crop-quality.ts#rootHoldingAlerts` |
| Recovery action | Sorting/diversion removes the bad lot without healing neighbours. | `src/farmbench/engine/elevator.ts#buildSettlementTicket` |
| Buyer/disposal gate | Rejected lots fall to the 0.8x spot fallback or feed diversion at the same grade truth. | `src/farmbench/engine/timing-curves.ts#contractSettlementMode`, `src/farmbench/engine/timing-curves.ts#CONTRACT_FALLBACK_FACTOR` |
| Ledger/NAV settlement | Each lot settles independently; NAV aggregates without cross-subsidy. | `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: Fully functional
Evidence class: source-verified
