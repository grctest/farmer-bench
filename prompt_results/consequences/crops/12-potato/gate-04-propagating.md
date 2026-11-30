# Gate 04 — Propagating (potato)

Gate statement: blight, bruised/wet lots and rejected grades reach rotation successors, shared cellar, buyers and cash through real callers.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Rotation history and cellar transfers propagate | Transfer/sale schemas |
| Registration/availability predicate | Same predicate for all outlets | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | Shared engine path | `src/farmbench/runner/dispatcher.ts#invokeTool` |
| Engine mutation | Rotation pressure + mixing share + blight quality propagate | `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure`, `#potatoBlightQuality`, `src/farmbench/engine/storage-logistics.ts#binMixingSpoilageShare` |
| Scheduler/Night caller | Cellar/root lots flagged across shared stock | `src/farmbench/engine/storage-logistics.ts#selectStorageLotsForAir` |
| Persisted state | Shared-cellar damage persists on neighbours | Lot state |
| Observation/alert | Blight and holding alerts name fields/lots | `src/farmbench/engine/crop-quality.ts#rootHoldingAlerts` |
| Recovery action | Segregate, cool, sort at cost | Cellar correction path |
| Buyer/disposal gate | Downgrade via contamination path | `src/farmbench/engine/specialty-contracts.ts#contaminationDowngrade` |
| Ledger/NAV settlement | Downgraded price settles once | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` |
| Gap | Solanaceous-specific blight schedule is generic host-group pressure | MISSING — solanaceous→potato blight schedule binding |

Verdict: Partially functional
Evidence class: source-verified
