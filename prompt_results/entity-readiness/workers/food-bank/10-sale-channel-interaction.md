# 10 — Interaction with sale channels and the false-sale guard

**Scope.** Donation is cleanly separated from `spot_elevator`, `coop_contract`
and direct sale channels; a lot cannot be both sold and donated; donation never
inherits a settlement ticket.

**Stage verdict: Partially functional** (source-verified; FB-M2).

## Trace

| Element | Exact source |
|---|---|
| Donate vs trade | `trade_with_neighbour` (order 85) refuses `food_bank` via `TRADE_COUNTERPARTY_KINDS`; `donate` (order 87) is a distinct tool with its own handler |
| Donate vs sale tools | `sell_spot`, `settle_elevator`, `deliver_to_coop`, `sell_direct` take lot/contract ids, not a neighbour id; `donate` takes `neighbourId` and never calls `sellSpotLot` or `buildSettlementTicket` |
| Shared outlet guard | `lotSettlementGuard` is used by `donate` (lien, graded, byproduct) and by sale/processing outlets; keeps the lien gate common |
| Double-consumption | Donation reduces `inventory.quantity`; replay guard by `deriveDonationTransferId`; quantity check prevents selling more than remains |
| Reservation gap | `markets.ts` blocks a sale above unreserved quantity; `lotSettlementGuard` does not (FB-M2) |
| Ticket boundary | `buildSettlementTicket` appears only in the `trade_with_neighbour` sell branch and in `deliver_to_coop`, never in `donate` |
| Ledger boundary | Donation product branch posts nothing; sale branches post cash/other_income |

## Evidence matrix

| Claim | Class |
|---|---|
| Donation is never a sale | source-verified |
| Donation cannot inherit or build a settlement ticket | source-verified |
| A lot cannot be both fully sold and donated | source-verified |
| Reserved (haul/crop-share) bushels can be donated | source-verified (FB-M2) |
| Runtime channel isolation | not re-probed |

## Findings

FB-M2 (reservation gate missing).
