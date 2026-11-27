# Stage 6 — Ticket reconciliation

Check: Does `buildSettlementTicket` deduct shrink weight and drying cents from the amount actually paid?

## What works

For ticket-based paths, yes: `buildSettlementTicket` (`elevator.ts:871-934`) pushes `moisture_shrink` as `-round(shrinkBu * price)` (`:876-885`) and `drying_charge` (`:887`) into deductions, and `netCents = gross + deductions` (`:933`). `ticketGradeDiscountCents` (`:1077-1084`) reconciles a raw gross against the discounted paid value; `settlementCashReconciliation` (`:1087-1092`) compares ticket net to cash received.

## What is broken or missing for an AI agent

For the primary `sell_spot` path, reconciliation lives in `sellSpotLot` (`markets.ts:857-910`) rather than `buildSettlementTicket`: paid bushels and fee are embedded in `grossRevenueCents`/`revenueCents`. `elevatorSettlementCents` (`:274-281`) delegates to the ticket only for object input; its legacy numeric form subtracts flat discount/drying cents and is not the live spot path.

## How to fix

Emit one canonical ticket from `sellSpotLot` and have the numeric `elevatorSettlementCents` overload delegate to it.

## Evidence

Source-verified by the cited file/symbol pairs and live-caller chains; no runtime dispatcher probe was executed.
