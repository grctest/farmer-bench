# Stage 5 - Settlement ticket

Trace `buildSettlementTicket` and `settledLotPriceCents`; is the haircut applied
to cash or receivables?

## Trace

Two separate mechanisms:

1. **Grade haircut into the payable price** - `settledLotPriceCents`
   (`src/farmbench/engine/market-sale-paths.ts:474`) applies
   `qualityAdjustedPriceCents(marketPrice, grade)` at line 562, then
   counterparty terms (`:614`) and crop docks (`:658`). `sell_spot` passes the
   result as `effectivePrice` to `sellSpotLot` (`markets-tool-sell-spot.ts:681-744`),
   which posts `paidQuantity * settlementPrice` as gross and subtracts the drying
   fee (`markets.ts:950-954`). Cash is credited (or receivables for deferred
   settlement, `:958-979`). The haircut is therefore inside the cash amount.

2. **Line-item elevator ticket** - `buildSettlementTicket`
   (`src/farmbench/engine/elevator.ts:916`) prints a `grade_discount` line and
   sums it into `netCents` (`:926-1014`). `elevatorSettlementCents` delegates to
   it when given a ticket input (`:298-313`). `settlementTicketForLot`
   (`:1034`) builds that ticket with `gradeDiscountFromPriceCents`, but it has no
   caller (see stage 6).

## Evidence matrix

| Item | Detail | Source | Evidence |
|---|---|---|---|
| Haircut in spot price | `qualityAdjustedPriceCents` in `settledLotPriceCents` | market-sale-paths.ts:562 | source-verified |
| Cash posting | gross = paidQty * price, minus drying | markets.ts:950-979 | source-verified |
| Receivables route | `settlementAccount='receivables'` | markets.ts:861, 958-979 | source-verified |
| Ticket grade line | `grade_discount` | elevator.ts:933, 1067 | source-verified |
| Ticket net | sum of all lines | elevator.ts:1004-1014 | source-verified |
| Ticket-from-lot caller | none | elevator.ts:1034 | source-verified |

## Assessment

The haircut is applied to both cash (spot) and the ticket net. The ticket-from-lot
helper is unreachable, so the second route is only exercised when a caller
constructs `SettlementTicketInput` itself.
