# Stage 8 — Cancellation, penalties and failure modes

**Stage verdict:** Partially functional (source-verified; not runtime-probed).

Cancelling an undelivered order has a defined, balanced reversal: the loan
principal/interest legs are reversed, the equipment asset and cash are reversed,
and the machine is removed; there is no cancellation fee. A delivered machine
cannot be cancelled — `cancel_machine_order` routes it through `sell_machine`
(auction settlement, 3% commission + 15,000c transport). A failed auction
reserve posts the 7,500¢ failed-sale fee once and enters `not_sold`; relisting
does not recharge. All named rejection codes are specific and non-destructive.
The only defect here is the leaked tax-basis marker after cancellation
(EQD-05); no path mints cash or delivers a machine without payment.

## Evidence matrix

| Gate | Public tool/action and exact schema | Registration and availability predicate | Handler | Engine mutation / persisted state | Observation / alert | Ledger / NAV | Exact source symbols | Evidence |
|---|---|---|---|---|---|---|---|---|
| Cancel undelivered order | `cancel_machine_order` (`machineId`); phase `M/A/E` | Order 44.5; rejects unknown (`UNKNOWN_MACHINE`) and machine in use (`MACHINE_IN_USE` + `enablingTool`) | Reverses `equipment-loan-*`: cash credit/term_loan debit for principal, term_loan debit/interest credit for accrued interest; then equipment credit/cash debit (or asset-only for unfinanced); removes the machine and loan | Machine removed; loan removed; `equipment_purchase_seq` untouched | `cancelled: true`, `loanId`, reversed amounts | Balanced; cash returns to the pre-order level; `assertStateInvariants` is callable after | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` (`cancel_machine_order`) | source-verified |
| Cancel delivered machine | Same tool, delivered path | `machineDelivered` true | Delegates to `sell_machine`; returns `returned: true` and the settlement basis | Machine sold at its resale quote; listing `sold`/closed | `returned: true`, `settlementBasis: 'auctionSettlement'` | Net proceeds after 3% + transport; disposal gain/loss booked | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`; `src/farmbench/engine/machinery.ts#auctionSettlement` | source-verified |
| Failed quote/failed sale | `settle_machine_auction` with a reserve above the hammer | Phase `M/A/E`; listing must be open/relisted | `auctionMeetsReserve` false → posts `AUCTION_RELIST_COST_CENTS` once under `auction-failed-fee:<listingId>`; stamps `relistCostCents`; status `not_sold` | `listing.status = 'not_sold'`, `relistCostCents += 7,500` | `MACHINE_AUCTION_UNSOLD`; `NEEDS_RELIST` on re-settle; `enablingTool: 'relist_machine_auction'` | `contractor_expense` debit / cash credit once | `src/farmbench/tools/registry/machinery-auction.ts#auctionToolEntries`; `src/farmbench/engine/machinery.ts#AUCTION_RELIST_COST_CENTS` | source-verified |
| Relist | `relist_machine_auction` | Listing must be `not_sold`; phase `M/A/E`; lien/herd/work-order gates repeat | Sets status `relisted`; optional new reserve; no fee | Listing persists | `relistFeeCents: 0`, `relistCostCents` retained | No posting | `src/farmbench/tools/registry/machinery-auction.ts#auctionToolEntries` | source-verified |
| Rejection codes | All dealer tools | Dispatcher phase gate + handler gates | `INSUFFICIENT_CASH`, `INSUFFICIENT_FUNDS`, `DUPLICATE_EQUIPMENT`, `DUPLICATE_MACHINE`, `DUPLICATE_FINANCING`, `LOAN_LIMIT_EXCEEDED`, `NO_NEW_CREDIT`, `USED_UNAVAILABLE`, `UNKNOWN_EQUIPMENT`, `UNKNOWN_MACHINE`, `TIER_NOT_QUALIFIED`, `LEAD_TIME_EXCEEDS_HORIZON`, `STALE_ADVICE`, `VALIDATION_ERROR`, `ALREADY_SETTLED`, `REPAIR_ALREADY_PENDING`, etc. | Refusals return the input state unchanged; no partial posting | Specific codes; many carry `enablingTool` | No ledger movement on refusal | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`; `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries`; `src/farmbench/tools/registry/machinery-auction.ts#auctionToolEntries`; `src/farmbench/tools/tool-codes.ts` | source-verified |
| Wrong phase | Dispatcher phase list (`buy_machine` M/A/E etc.) | Dispatcher validates phase before handler | Returns phase refusal; never invokes handler | No mutation | n/a | No posting | `src/farmbench/runner/dispatcher.ts#invokeTool`; `src/farmbench/tools/registry.ts#availableToolsForState` | source-verified |
| No free delivery | buy/auction/repair handlers | All mutating paths check payment/underwriting before mutating | Purchase checks `costCents > fundedState.finance.cashCents` before adding the machine; auction checks lien/machine; repair checks cash and parts | No machine added without a successful posting | Refusal codes | No mint | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`; `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries` | source-verified |
| Tax basis after cancel | n/a (side effect) | n/a | `cancel_machine_order` reverses asset/cash/loan but never deletes `programsState.funds[taxBasisKey(machineId)]` set by `recordPurchaseBasis` | Phantom `tax_basis:<machineId>` persists | Not surfaced | Inflates `recordedPurchaseBasisCents` | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`; `src/farmbench/engine/equipment-acquisition.ts#buyMachine`; `src/farmbench/engine/tax.ts#recordPurchaseBasis`, `#recordedPurchaseBasisCents` | source-verified |

## Trace

1. `cancel_machine_order` looks up the machine, rejects a bound machine, then
   branches on `machineDelivered`.
2. Undelivered: it finds the `equipment-loan-<id>-*` loan, reverses principal
   and accrued interest, reverses the equipment/cash base, and removes the
   machine + loan. It does not clear the tax-basis marker.
3. Delivered: it calls `sell_machine`, which applies the resale quote net of
   commission and transport and closes any open auction listing.
4. Auctions: `settle_machine_auction` either posts the failed-sale fee once and
   marks `not_sold`, or credits net proceeds and removes the machine.
5. Every failure returns the input state; no path creates a machine without a
   successful payment/financing posting.

## Defects touching this stage

- **EQD-05 (Low):** cancellation/sale leaves `tax_basis:<machineId>` in
  `programsState.funds`.
- No critical or high failure-mode defects: no money mint, no free delivery.

## Evidence class

`source-verified`. The existing ED-06/ED-12/ED-13 test for cancellation and
unknown-order rejection is `committed-artifact`; not executed.

