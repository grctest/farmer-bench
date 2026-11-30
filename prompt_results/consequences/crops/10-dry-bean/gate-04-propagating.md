# Gate 04 — Propagating (dry bean)

Gate statement: Sclerotinia, wet lots and rejected grades reach rotation successors, shared bins, buyers and cash through real callers.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Rotation history read from persisted fields; bin moves co-mingle lots | Sale and transfer tools carry lot ids |
| Registration/availability predicate | Same availability predicate for all outlets | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | Dispatcher routes through engine, not around it | `src/farmbench/runner/dispatcher.ts#invokeTool` |
| Engine mutation | Rotation pressure discounts successor yield; mixing share damages neighbours | `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure`, `src/farmbench/engine/storage-logistics.ts#binMixingSpoilageShare` |
| Scheduler/Night caller | Heating-risk lots flagged nightly across shared inventory | `src/farmbench/engine/storage-logistics.ts#siloHeatingRiskLots`, `src/farmbench/engine/drying.ts#grainStorageRiskReadout` |
| Persisted state | Shared-bin moisture spread persists on neighbour lots | `src/farmbench/engine/drying.ts#binEntryAllowed` guard + mixing share |
| Observation/alert | Neighbour-risk and heating notices name lots | `src/farmbench/engine/observe-views-slices.ts` grain readout |
| Recovery action | Segregation via aeration/dry; no free decontamination | `src/farmbench/engine/drying.ts#dryGrainLot` |
| Buyer/disposal gate | Rejected lot downgraded via contamination path | `src/farmbench/engine/specialty-contracts.ts#contaminationDowngrade` |
| Ledger/NAV settlement | Downgraded price settles to cash once | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` |
| Gap | Sclerotinia host specificity is generic rotation pressure, not white-mold fungicide-timing linked | MISSING — Sclerotinia-specific `rotationPathogenPressure` host link for sunflower→dry_bean |

Verdict: Partially functional
Evidence class: source-verified
