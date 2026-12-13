# Stage 6 - Ticket reconciliation: does `buildSettlementTicket` deduct shrink weight and drying cents from the amount paid?

## What the loop needs

The receipt the agent reads should be the same arithmetic as the cash posted: gross, moisture-shrink, drying, grade haircut, dockage and queue, summing exactly to the net. Any variance should fail closed, not credit an unverified amount.

## Source trace

`src/farmbench/engine/elevator.ts#buildSettlementTicket`:

- `shrinkCents = round(shrinkQuantityBu * priceCentsPerBu)` -> `moisture_shrink` line (negative).
- `drying_charge`, `grade_discount`, `cracked_grain_dockage`, `bin_mixing_dockage`, `mycotoxin_dockage`, `inspection_defect`, `queue_idle`, `handling_fee`, `freight` lines.
- `netCents = max(0, gross + premium + reputation delta - deductions)`.

Live callers:

- `src/farmbench/tools/registry/logistics.ts#settle_elevator` builds the ticket from the same shrink/fee/dockage values it settles (lines 1971-1982), then `settlementCashReconciliation` compares `ticket.netCents` with the cash actually posted by the ledger (lines 1988-1994). A variance returns `SETTLEMENT_RECONCILIATION_FAILED` with unchanged state. This is the model implementation.
- `src/farmbench/tools/registry/community.ts:715` (co-op) and `:1085` (neighbour) build a ticket for display, but neither reconciles it against posted cash.
- `src/farmbench/tools/registry/markets-tool-sell-spot.ts` does not build a ticket at all; it returns `scaleShrinkQuantity`, `dryingFeeCents` and `revenueCents` as loose fields.

## What works

- On the full `settle_elevator` path the ticket is authoritative: shrink and drying are real negative lines, and a mismatch cannot post.
- Replay protection: `elevatorSettlementTicketId` derives the receipt id from lot/year/day/work order and `persistElevatorSettlement` refuses duplicates (`logistics.ts:1447-1473`, `elevator.ts:1243`).

## What is broken or missing

- Ticket authority is not uniform. The co-op ticket is display-only: `sellSpotLot` posts `conformingBushels * quotedPrice - dryingFee` while `ticket.netCents` is only used to derive a price in the neighbour path (`community.ts:1091-1095`) and never checked against cash. Rounding can differ by cents with no fail-closed guard (F-14-06).
- `sell_spot` gives the agent no line-item receipt, only aggregate fields, so the two outlets cannot be compared line by line.

## Fix

Factor the `settle_elevator` reconciliation block into a shared helper (e.g. `elevator.ts#settleWithTicket`) and call it from the co-op and neighbour paths, returning `SETTLEMENT_RECONCILIATION_FAILED` on variance. Return a `settlementTicket` object from `sell_spot` built from the same inputs it settles.
