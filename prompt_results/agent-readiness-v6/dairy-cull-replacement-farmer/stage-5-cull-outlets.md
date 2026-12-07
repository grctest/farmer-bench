# Stage 5 - Cull outlets

Do `cull_livestock`, `manage_livestock action=sell|auction|processor_delivery`, `send_to_processing`, `process_livestock` and `sell_product` share capacity, commission, bid, receivable, inventory and sale-gate rules?

## Evidence matrix

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | each outlet has one registry entry |
| Reachable | Pass | capacity/cash/gate prerequisites checked before settlement |
| Executed | Pass | real handlers dispatch to engine settlement helpers |
| Effective | Pass | fees/spreads/prices are engine-derived, not caller-supplied |
| Observable/recoverable | Pass | rejections (`NO_DELIVERY_SLOT`, `AUCTION_UNSOLD`, gate codes) are non-destructive |
| Settled/durable | Pass | cash/receivable/inventory post once |
| Repeatable | Pass | slots are a persisted ledger |

## Trace

- **Tool/schema:** `cull_livestock`; `manage_livestock action=sell|auction|processor_delivery`; `send_to_processing` (`species`, integer `headCount`, optional `herdId`, `pickupDay`); `process_livestock`; `sell_product`.
- **Registration/availability:** `src/farmbench/tools/registry/animal-care.ts#animalCareToolEntries`; `src/farmbench/tools/livestock/registry-livestock-depth.ts#manageLivestockDepth`; `src/farmbench/tools/registry/markets.ts#marketsToolEntries`; `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`.
- **Handler:** auction path `manageLivestockDepth` -> `auctionSale`; processor path `send_to_processing`/`processor_delivery` -> `withProcessorSlotBooking`; product path `sellLivestockProduct`.
- **Engine mutation:** `src/farmbench/engine/livestock-value.ts#removeHeadAndValue` (single proportional write-down), `src/farmbench/engine/livestock-processing.ts#withProcessorSlotBooking` (persisted slot ledger), `postLedgerEntry`.
- **Scheduler/Night caller:** `src/farmbench/engine/market-system.ts#settleDueProcessing` is called on Night at `market-system.ts:437`; scheduled pickups clear on the due date.
- **Persisted state/invariants:** processor slot ledger keyed by `processorSlotLedgerKey`; scheduled receivable items; inventory lots with `processedLotProvenance`.
- **Observation/alert:** `get_processor_queue` and observation project remaining slots and pickup risk.
- **Ledger/NAV:** `cullSettlementCents` (`commission + yardage`, shrink as spread, payout multiplier applied once) is the single breakdown every outlet reports; `removeHeadAndValue` throws unless `valueRemoved + remaining == startingValue`.
- **Source symbols:** `src/farmbench/engine/livestock-processing.ts#auctionFeeSchedule`, `#AUCTION_BID_SPREAD_FRACTION` (0.16), `#processorDeliverySlots`, `#DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD` (500), `#processorDailyCapacity`, `#processorPickupFromSale`, `#auctionSale`, `#cullSettlementCents`, `#processorTransportSettlement`.
- **Evidence class:** source-verified.

## Assessment

Fully functional at the settlement seam. Auction reserve is `0.85` of book value and shrink `2.5%`, both engine-owned; caller bid/reserve/commission/shrink values are echoed as ignored. `send_to_processing` now reads `herdId` (`markets.ts:1328,1356-1398`) so a specific pen can be routed; without it the handler keeps the documented first-eligible-herd compatibility behaviour. Processor capacity is a persisted per-processor slot ledger and is checked before head/value removal.
