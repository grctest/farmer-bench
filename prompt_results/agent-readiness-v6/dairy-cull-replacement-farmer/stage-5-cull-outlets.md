# Stage 5 — Cull outlets

## Stage verdict

Partially functional. Auction, cull, product and processing outlets share the authoritative sale gate and post real cash/receivables, but `manage_livestock action=processor_delivery` trusts caller capacity and weight bounds while `send_to_processing` uses fixed catalog-derived values; the herd-scale capacity helper is unwired (source-verified; runtime not re-probed).

## Scope

Compare `cull_livestock`, `manage_livestock action=sell|auction|processor_delivery`, `send_to_processing`, `process_livestock` and `sell_product`: slot capacity, commissions, spreads, receivables, lots and all-outlet gate parity.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `cull_livestock` (`animal-care.ts:623`), `send_to_processing` (`markets.ts:895`), `sell_product`/`buy_livestock` livestock group, `manage_livestock` depth actions (`registry-livestock-depth.ts#manageLivestockDepth`). | source-verified |
| Provider schema / fallback / aliases | `manage_livestock` fallback admits `dailyCapacityHead`, `minWeightKg`, `maxWeightKg`, `headCount`, `head`; `send_to_processing` admits `species`, `head`/`headCount`, `pickupDay`, `transportCondition`. | source-verified |
| Dispatcher validation | `validateToolArgs`; integer head and sale-gate checks before mutation. | source-verified |
| Handler | `manageLivestockDepth` auction (:330-463) and processor_delivery (:465-599); `send_to_processing` markets handler (:901-1130); `sellLivestockProduct` (:189-946). | source-verified |
| Engine mutation | `src/farmbench/engine/livestock-processing.ts#auctionSale`, `#auctionBidsFromPrice`, `#auctionFeeSchedule`, `#processorDeliverySlots`, `#processorTransportSettlement`, `#cullSettlementCents`, `#processorPickupFromSale`; `src/farmbench/engine/market-system.ts#settleDueProcessing` (:713-773). | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/market-system.ts:248-256` settles due processing receivables on Night. | source-verified |
| Persisted state / invariants | `processorDeliveryUsage` per day, scheduled `kind:'processing'` items, inventory lots; `assertStateInvariants` scheduled-item and ledger checks. | source-verified |
| Observation | `get_processor_queue`, `get_observation` show slots, fees and gate clocks. | source-verified |
| Ledger / NAV / scoring | Auction/ cull cash debit `cash`; processor books `receivables` then Night cash; `scoreFarmRun` includes remaining herds, inventory and receivables. | source-verified |

## Positive path

A cleared herd is routed to the higher net outlet; auction cash posts immediately, processor delivery books a receivable that Night collects once.

## Negative / guard path

`AUCTION_UNSOLD`/`NO_DELIVERY_SLOT` are non-destructive; blocked sales return gate codes; caller fee arguments (`commissionBps`, `yardageCentsPerHead`, `shrinkPct`) are reported ignored.

## Citations

`src/farmbench/tools/livestock/registry-livestock-depth.ts:330-599`; `src/farmbench/tools/registry/markets.ts:895-1130`; `src/farmbench/engine/livestock-processing.ts#processorDeliverySlots`, `#auctionSale`; `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`.

## Stage findings

- **DC-01 — High:** `manageLivestockDepth processor_delivery` reads `minWeightKg`/`maxWeightKg` (:524-525) and `dailyCapacityHead` (:538-542) from caller input, while `send_to_processing` derives capacity from `DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD` and weight bounds from the catalog (:984,:1069-1077).
- **DC-03 — Medium:** `src/farmbench/engine/livestock-processing.ts#processorDailyCapacity` (:56) and `#processorCapacityGate` (:91) have no live callers, so the documented herd-scale capacity never binds.
