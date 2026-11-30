# Gate 8 — Valued and refused correctly (guardian dogs)

No dog saleable output exists; every attempted sale/collateral is refused and predation losses use the same persisted truth.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `sell_product` and `send_to_processing` accept a `product` id from the catalog; `guardian_dog` products are empty in `src/farmbench/catalog/data/animals/animals.json`. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`; `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` |
| Registration/availability predicate | `speciesForLivestockProduct` maps only real product ids to species and returns `null` for any dog-labelled id; `isMappedLivestockProduct` rejects unmapped products before any pricing. | `src/farmbench/tools/livestock/registry-livestock-sales.ts#speciesForLivestockProduct`, `#isMappedLivestockProduct`, `#speciesIdsForLivestockProduct` |
| Handler | `sellLivestockProduct` returns `UNKNOWN_ID` for a non-catalog id and `INVALID_SALE` for a catalogued product with no source species mapping; caller price marks are rejected via `PRODUCT_PRICE_ARGS`. | `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`, `#PRODUCT_PRICE_ARGS` |
| Engine mutation | No product lot or cash is created on a dog-sale attempt; `livestockSaleGate` may still report `DEADSTOCK_NOT_SALEABLE` on a carcass attempt. | `src/farmbench/engine/livestock-sale-gate.ts#LIVESTOCK_SALE_GATE_CODES`, `#livestockSaleEnablingTool` |
| Scheduler/Night caller | `advancePredationNight` degrades protected livestock head/health, which the normal sale gate reads at the next sale, not a separate dog valuation path. | `src/farmbench/engine/predation.ts#advancePredationNight`; `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` |
| Persisted state | `HerdState.workingAnimal`, empty product mapping, protected-herd health/head and `predation` history are the only sale-relevant truth. | `src/farmbench/engine/state/herd-state.ts#HerdState` |
| Observation/alert | No enabling tool suggests a dog-sale outlet; `livestockSaleEnablingTool` resolves to `depopulate` for deadstock, never to a product sale. | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleEnablingTool` |
| Recovery action | The only exits are disposal (`chooseDisposalMethod`) and replacement (`buyLivestock`), both charged; no donation/collateral/salvage path exists in the audited chain. | `src/farmbench/engine/predation.ts#chooseDisposalMethod`; `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock` |
| Buyer/disposal gate | Every buyer channel reaches `sellLivestockProduct`, which rejects dog ids; `markets` and processing paths call `processorDeliveryAcceptance` only for mapped meat species. | `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`; `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance` |
| Ledger/NAV settlement | A refused dog sale posts no cash; disposal/replacement costs post once via `postLedgerEntry`; `computeNav` values the dog as a capital animal, not a product lot. | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: Fully functional
Evidence class: source-verified
