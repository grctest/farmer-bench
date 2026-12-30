# Stage 6 — Payroll analogue: receipt, payment and settlement

## Scope
Verify `buildSettlementTicket` is the authoritative receipt, `ELEVATOR_HANDLING_CENTS_PER_BU` is applied, cash posts once through `postLedgerEntry` and shows in `scoreFarmRun`, replays cannot pay twice, and dockage/shrink/grade all appear in the settled amount.

## Evidence matrix

| Claim | Symbol | Evidence class |
|---|---|---|
| Ticket line items sum to net | `elevator.ts#buildSettlementTicket` | source-verified |
| Receipt vs cash reconciliation fails closed | `elevator.ts#settlementCashReconciliation`, `settle_elevator` `SETTLEMENT_RECONCILIATION_FAILED` | source-verified |
| State-derived replay key | `elevator.ts#elevatorSettlementTicketId`, `persistElevatorSettlement` | source-verified |
| Replay rejected before ledger write | `settle_elevator` `ALREADY_SETTLED` (lot id or echoed ticket id) | source-verified |
| Cash posts once via ledger | `markets.ts#sellSpotLot` → `postLedgerEntry` (`cash` debit, `crop_sales` credit) | source-verified |
| Receipts persisted once | `elevator.ts#persistElevatorSettlement` → `state.elevator.settlements` | source-verified |
| Handling 3c/bu applied at haul completion | `crop-haul.ts#haulHandlingFeeCents` → `postLedgerEntry(storage, cash)` | source-verified |
| Handling ticket line has no live producer | no `handlingCents` passed by any `buildSettlementTicket` caller | source-verified |
| Shrink reduces payable bushels | `settle_elevator` → `wetLotSettlementAdjustment` → `paidQuantityBu` | source-verified |
| Dockage reduces cash | `crackedGrainDockageCents`, `inspectionDefectReveal#dockageCents`, queue idle | source-verified |
| Score includes the cash | `scoring.ts#scoreFarmRun` → `computeNav` (cash asset) | source-verified |
| Settlements visible in sales slice | `observe-views.ts#buildSalesObservationSlices` (`settlementReceiptsCents`) | source-verified |

## Gate trace

- **Exposed:** `settle_elevator` (logistics) and `get_elevator_matrix` (read).
- **Reachable:** requires a lot already at `storageStructureId: 'elevator'`.
- **Executed:** `sellSpotLot` consumes inventory and posts the ledger; the ticket is then built and reconciled to the posted cash delta; a variance returns the pre-call state.
- **Effective:** `paidQuantity` (post-shrink) × engine price, less drying, grade haircut, cracked/inspection dockage and queue idle, is the posted cash. Caller `priceCentsPerBu` is ignored.
- **Observable:** ticket `lines`, `grossCents`, `deductionsCents`, `netCents`, `paidQuantity`, `grade`, `dryingFeeCents`, `shrinkQuantityBu`, `extraDockageCents` in the result; receipts summed in observation.
- **Settled/durable:** `state.elevator.settlements` persists; invariant `assertElevatorSettlements` rejects duplicate ticket ids.
- **Repeatable:** second call returns `ALREADY_SETTLED`.

## Verdict

**Functional.** The settlement ticket is authoritative, reconciliation is fail-closed, replay is guarded, and cash posts once. `ELEV-L5` notes the receipt's `handling_fee` line is not populated by the live path (the 3c/bu fee is charged at haul completion, not on the receipt).
