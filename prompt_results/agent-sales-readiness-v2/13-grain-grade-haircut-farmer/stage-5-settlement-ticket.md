# Stage 5 — Settlement ticket

Check: Trace `buildSettlementTicket` and `settledLotPriceCents`; is the haircut applied to cash or receivables?

## What works
 `buildSettlementTicket` (`src/farmbench/engine/elevator.ts:871-934`) builds exact line items: `gross` plus `certification_premium` and negative `moisture_shrink`, `drying_charge`, `grade_discount`, dockage and queue lines (`:876-90`), summing to `netCents` (`:933-934`). `ticketGradeDiscountCents` (`:1077-1084`) reconciles a raw gross minus shrink against the discounted value actually paid, and `settlementCashReconciliation` (`:1087-1092`) compares ticket net to posted cash. The live cash path is not the ticket alone: `sellSpotLot` (`src/farmbench/engine/markets.ts:794-928`) uses the grade-discounted `settlementPriceCents` from `spotQuoteForLot`, multiplies by `paidQuantity` (`:857`), subtracts the drying fee (`:861`), updates `finance.cashCents` (`:865-868`, `:912-917`) and posts balanced `cash`/`receivables`, `storage`, `crop_sales` ledger entries (`:871-910`). `settlementAccount` defaults to `cash`; forward/collections paths can request `receivables` (`:804`). Grade haircut therefore lands in cash, and shrink/drying in cash and named ledger lines. [[lat.md/enterprise-economics#Chains and sale paths]]

## What is broken or missing for an AI agent
 `buildSettlementTicket` is called from `elevatorSettlementCents` (`:274-281`) and from `src/farmbench/tools/registry/community.ts:572,915`, but not from `sell_spot`: the spot tool prices the lot through `settledLotPriceCents` and posts through `sellSpotLot`. Two settlement representations therefore coexist; the ticket's `grade_discount` line is informational for spot unless `ticketGradeDiscountCents` is explicitly invoked. An agent reading only the ticket from a community/donation path must not assume `sell_spot` produces that exact line set.

## How to fix
 Emit a canonical `settlementTicket` row from `sellSpotLot` (or from the `sell_spot` tool) so cash, ledger and displayed lines share one receipt, and cite it in the `sell_spot` response.

## Evidence

Source-verified via the cited file/symbol pairs and live-caller chains. No runtime dispatcher probe was executed for this audit.
