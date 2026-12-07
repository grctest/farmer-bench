# Stage 7 - No-mint invariant

Compare cash, receivables, inventory and NAV; is there any transition where cash appears without a matching asset leaving?

## Evidence matrix

| Item | Source symbol | Evidence class | Result |
|---|---|---|---|
| Inventory decrement | markets.ts:963 `consumeInventoryQuantity(farm.inventory, lotId, quantity)` | source-verified | Asset leaves |
| Quantity guard | markets.ts:899-923: lot must exist, match crop, and hold `quantity` beyond crop-share/haul reservations | source-verified | Fail-closed |
| Balanced ledger | markets.ts:965-1003: proceeds debit = crop_sales credit; drying debit to storage | source-verified | Balanced |
| Price floor | markets.ts:937-941: refuses if the authoritative quote is not positive (`UNPRICED_CROP`) | source-verified | Cannot sell unpriced |
| Price cap | markets.ts:942-949 | source-verified | Cannot exceed 2x quote |
| Cash safe-integer guard | markets.ts:958-962 | source-verified | Overflow refused |
| Receivables variant | markets.ts:955-957, 964 | source-verified | Deferred sale cannot post negative proceeds |

## Trace

For every successful sale, the quantity is removed from a specific lot and an equal-or-lower value is credited to cash/receivables, with the offsetting sales revenue on the ledger. There is no branch that credits cash without consuming inventory: the sale is the only writer, and `sellSpotLot` requires both a positive authoritative price and sufficient unreserved inventory.

## What is broken/missing

No mint path found. The only residual risk is reporting (S29-2): cash is correct, but the reported unit price can overstate what was paid when the cap binds.
