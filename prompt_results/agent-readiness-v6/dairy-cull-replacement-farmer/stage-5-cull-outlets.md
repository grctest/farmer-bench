# Stage 5 — Cull outlets (fully functional)

All live-animal, auction, processor and product outlets share the sale gate and engine-derived fees; receivables and inventory settle once.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | `cull_livestock`, `send_to_processing`, `manage_livestock action=auction\|processor_delivery\|sell`, `process_livestock`, `sell_product` |
| Reachable | Pass | source-verified | livestock/markets domains; `LIVESTOCK_ONLY_TOOLS` gates product sale |
| Executed | Pass | source-verified | `livestockSaleGate` called by each outlet handler |
| Effective | Pass | source-verified | `auctionFeeSchedule` (`livestock-processing.ts:335`), `cullSettlementCents` (:384), `processorDeliverySlots` (:601), `AUCTION_BID_SPREAD_FRACTION=0.16` (:36), `DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD=500` (:45) |
| Observable | Pass | source-verified | fee previews and queue via tools |
| Settled | Pass | source-verified | `settleDueProcessing` (`market-system.ts:862`, Night caller :324) clears receivables once |
| Repeatable | Pass | source-verified | seeded bids |

## Trace

`cullSettlementCents` applies `payoutMultiplier` once to `gross - fee - shrink`; `processorDailyCapacity` scales to 0.6 of total head (at least the largest herd, capped at 500) so a small farm is not blocked. `processorDeliverySlots` sorts by ready day, priority, welfare score and id, assigns finite slots and queues overflow. All outlets call the same `livestockSaleGate`, so standstill/quarantine/withdrawal/certificate/deadstock parity holds.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Engine-derived fees/capacity | source-verified | `livestock-processing.ts#auctionFeeSchedule` :335, `#processorDeliverySlots` :601 |
| Receivable cleared once at Night | source-verified | `market-system.ts#settleDueProcessing` :862, caller :324 |

No finding at this stage. No runtime probe.
