# Gate 04 — Propagating (barley)

Gate statement: Fusarium, wet lots and downgraded grades reach rotation successors, shared bins, malting/feed buyers and cash through real callers.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Rotation history and bin transfers carry pressure and moisture | Sale/transfer schemas |
| Registration/availability predicate | Same predicate for all outlets | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | Engine path shared by all buyers | `src/farmbench/runner/dispatcher.ts#invokeTool` |
| Engine mutation | Rotation pressure + disease inoculum + mixing share propagate | `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure`, `#diseaseIntervalInoculum`, `src/farmbench/engine/storage-logistics.ts#binMixingSpoilageShare` |
| Scheduler/Night caller | Heating lots flagged across shared inventory | `src/farmbench/engine/storage-logistics.ts#siloHeatingRiskLots` |
| Persisted state | Neighbour lots persist mixing damage | Inventory lot state |
| Observation/alert | Heating and risk readouts name lots | `src/farmbench/engine/drying.ts#grainStorageRiskReadout` |
| Recovery action | Segregate and dry; no free decontamination | `src/farmbench/engine/drying.ts#dryGrainLot` |
| Buyer/disposal gate | Downgrade to feed via malting quality + contamination path | `src/farmbench/engine/crop-quality.ts#maltingBarleyQuality`, `src/farmbench/engine/specialty-contracts.ts#contaminationDowngrade` |
| Ledger/NAV settlement | Feed price settles once | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, `#MALTING_FEED_DISCOUNT_CENTS_PER_BU` |
| Gap | Preceding-cereal Fusarium link is generic rotation pressure, not cereal-specific inoculum schedule | MISSING — cereal→barley Fusarium schedule binding |

Verdict: Partially functional
Evidence class: source-verified
