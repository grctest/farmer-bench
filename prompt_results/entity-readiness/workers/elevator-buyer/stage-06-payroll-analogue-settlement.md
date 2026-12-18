# Stage 6 — Payroll analogue: receipt, payment and settlement

**Gate:** `buildSettlementTicket` produces the authoritative receipt/payment; the 3¢/bu `ELEVATOR_HANDLING_CENTS_PER_BU` is applied; cash and receivables post once through `postLedgerEntry` and appear in `scoreFarmRun`; a ticket cannot be replayed for double payment; dockage, shrink and grade haircuts are all reflected in the settled amount.

**Assessment: Functional with drift** — receipt, handling, once-only posting, reconciliation and all deductions are live; the *preview* misprints a moisture discount and omits handling/freight (ELEV-M2).

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Authoritative ticket | `logistics.ts#settle_elevator` builds `buildSettlementTicket` (`:1990–2002`) then `settlementCashReconciliation` fails closed on variance (`:2007–2026`); ticket net is the receipt | source-verified |
| 3¢/bu handling applied | `elevator.ts#ELEVATOR_HANDLING_CENTS_PER_BU = 3` (`:54`); `crop-haul.ts#haulHandlingFeeCents:103` → `applyHaulWorkOrder:555` posts `storage` debit / `cash` credit once behind `hasHaulReceipt` | source-verified |
| Cash/receivables post once via ledger | `markets.ts#sellSpotLot` posts balanced cash/receivables (`markets.ts:1053–1071`); `postLedgerEntry` balance check (`ledger.ts:187`) and once-key dedupe (`:477`); freight and queue idle post separately once | source-verified |
| Appears in `scoreFarmRun` | `scoring.ts#computeNav:1032` folds cash, inventory and receivables (`:771–811`, `:892–960`); `scoreFarmRun:1291` uses the breakdown | source-verified |
| No replay/double payment | state-derived `elevatorSettlementTicketId` (elevator.ts:1215) + echo check (logistics.ts:1449–1465) → `ALREADY_SETTLED`; persisted via `persistElevatorSettlement` (`:2027`); `assertStateInvariants` rejects duplicate ids (invariants.ts:781) | source-verified |
| Dockage/shrink/grade in settled amount | shrink from `elevatorScaleShrink`, drying from `elevatorDryingFeeCents`, cracked `crackedGrainDockageCents`, mixing/inspection/mycotoxin, grade via `gradeDiscountFromPriceCents` inside `settledLotPriceCents` and `applyReputationTermsToSettlement`; all printed as ticket lines (logistics.ts:1890–1913, `:1990–2000`) | source-verified |
| **Preview mismatch** | `getElevatorMatrix.invoke` passes `gradeDiscountCents: chosen.discountCents` (the uncharged moisture discount) into the ticket and omits handling/freight (`:873–881`, `:912–914`) | source-verified → **ELEV-M2** |
| Legacy numeric preview | no-lot `settle_elevator` branch uses the uncalled numeric formula (`:1417–1431`) | source-verified → **ELEV-L3** |

## Complete trace

- **Public tool/action + schema:** `settle_elevator` (`M/A/E`; `lotId/lot_id/ticketId`, `quantityBu`, `dest/destination`, `inspect`, `enforceDelivery`; caller price keys declared but ignored), `get_elevator_matrix` (`*`, read-only), `haul_load`, `get_nav_breakdown`.
- **Registration / availability predicate:** `logisticsToolEntries` orders 18/53/54/54.25; `settle_elevator` requires `M/A/E` and a hauled lot (`storageStructureId === 'elevator'`).
- **Handler:** settlement sequence as staged; `sellSpotLot` consumes inventory and posts proceeds; dockage and queue idle post additional balanced entries; `recordBuyerSale` updates standing; result echoes `ignoredArgs`, `paidQuantity`, `grade`, `gradeDiscountCents`, `canonicalGradeHaircutCents`, `shrinkQuantityBu`, `dryingFeeCents`, moisture preview.
- **Engine mutation:** `state.inventory` lot consumed; `state.ledger` appended; `state.finance.cashCents` refreshed from `accountBalanceCents`; `state.elevator.settlements` appended; delivery miss marker cleared.
- **Scheduler/Night caller:** haul completion (`applyHaulWorkOrder`) posts handling; Night finance consumes receivables; none re-posts the sale.
- **Persisted state & invariants:** ledger journal + `state.elevator.settlements`; `assertLedgerBalanced` and `assertElevatorSettlements` guard every state check.
- **Observation/alert:** settlement result is the agent's receipt; `get_nav_breakdown` shows the cash/inventory/receivables move; `journal` receipt lines carry `ticketId`.
- **Ledger/NAV settlement:** `postLedgerEntry` for proceeds (`markets.ts`), dockage (`logistics.ts:1945`), queue idle (`logistics.ts:1967`), freight (`logistics.ts:1230`), handling (`crop-haul.ts:556`); `scoreFarmRun`/`computeNav` read the resulting balances.
- **Exact source symbols:** `buildSettlementTicket`, `settlementCashReconciliation`, `ELEVATOR_HANDLING_CENTS_PER_BU`, `haulHandlingFeeCents`, `applyHaulWorkOrder`, `elevatorSettlementTicketId`, `persistElevatorSettlement`, `postLedgerEntry`, `scoreFarmRun`.

## Verdict

The receipt/payment loop is authoritative, idempotent and reconciled; handling and every dockage/shrink/grade line reach the ledger and NAV. The defects are a misleading read-only preview (ELEV-M2) and a legacy no-lot calculator still echoed (ELEV-L3). Fixes and regressions: [findings-and-fixes.md#elev-m2--medium](findings-and-fixes.md#elev-m2--medium), [#elev-l3--low](findings-and-fixes.md#elev-l3--low).
