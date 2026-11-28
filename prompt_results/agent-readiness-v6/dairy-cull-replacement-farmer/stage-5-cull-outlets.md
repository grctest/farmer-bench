# Stage 5 — Cull outlets (Fully functional)

`cull_livestock`, `sell|auction|processor_delivery`, `send_to_processing`, `process_livestock`, `sell_product` share the sale gate and settle once.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | `livestockToolEntries`, `animalCareToolEntries`, `marketsToolEntries`, `manageLivestockDepth` |
| Effective | Pass | source-verified | `auctionFeeSchedule`, `AUCTION_BID_SPREAD_FRACTION`, `processorDeliverySlots`, `DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD`, `processorPickupFromSale` (`engine/livestock-processing.ts`) |
| Settled | Pass | source-verified | receivables, inventory lots, cash and ledger post once; `settleDueProcessing` has live Night caller (`market-system.ts:324`) |

## Trace

All live-animal, auction, processor, product-lot and carcass outlets call `livestockSaleGate`, so standstill/quarantine/withdrawal/certificate/deadstock rules are identical. Engine-derived fees and finite slots prevent caller minting. No parity gap found in current source.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| All-outlet gate parity | source-verified | `livestockSaleGate` callers under `tools/` |
| Settlement single-post | source-verified | `market-system.ts#settleDueProcessing:862`, `ledger.ts#postLedgerEntry` |

No open finding. No runtime probe.
