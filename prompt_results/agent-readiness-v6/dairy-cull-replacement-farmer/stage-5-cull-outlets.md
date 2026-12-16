# Stage 5 — Cull outlets

Verdict: **partially functional**
Evidence: source-verified.

## Question
Do `cull_livestock`, `manage_livestock action=sell|auction|processor_delivery`, `send_to_processing`, `process_livestock` and `sell_product` share gates and settle honestly?

## Trace

| Element | Value |
|---|---|
| Public tools | `cull_livestock` (`animalCareToolEntries`), `manage_livestock` actions `sell`/`auction`/`processor_delivery` (`registry-livestock-depth.ts#manageLivestockDepth`), `send_to_processing` (`marketsToolEntries`), `process_livestock`, `sell_product` |
| Gate | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` for every live-animal and product outlet; `saleGateForHerd` for scoped sales; `checkLivestockSaleAllowed` for withdrawal |
| Processor | `src/farmbench/engine/livestock-processing.ts#processorDeliverySlots` (807), `#DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD` (500), `#processorDailyCapacity` (0.6 × herd head, ≥ largest herd, ≤ 500), `#processorSlotLedgerKey`/`#withProcessorSlotBooking` refusal before head removal, `#processorPickupFromSale` (489) for scheduled receivables
| Auction | `#auctionFeeSchedule` (541), `#AUCTION_BID_SPREAD_FRACTION` (0.16), `#cullSettlementCents` (590: payout multiplier once on gross − fee − shrink); caller bid/reserve/commission/shrink ignored
| Deadstock | `livestock-sale-gate.ts:134` maps `DEADSTOCK_NOT_SALEABLE` to enabling text `manage_livestock action:depopulate`
| Persisted state | head/value removal, inventory lots, scheduled pickups, receivables
| Ledger/NAV | proceeds post once; `removeHeadAndValue` keeps value conserved
| Invariant | `assertLivestock`, scheduled-item invariants
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective pass; Observable **partial** (deadstock remedy text is wrong); Settled pass; Repeatable pass.

## Gap (DC-F2)
A deadstock sale is correctly refused, but the enabling text points at `depopulate`, which does not clear dead individuals; the working remedy is the disposal task. An agent following the hint can loop.
