# Gate 02 — Immediate and stateful

Gate 2 requires that the first effect changes persisted grade, condition, hold, withdrawal, standing, contract, ticket or inventory state.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Grade stamp | Heat, sprout, smoke and cull grades stamp the lot | `src/farmbench/engine/grade-discounts.ts#CANONICAL_GRADE_DISCOUNTS` |
| Moisture stamp | Moisture and dockage stamp the elevator ticket | `src/farmbench/engine/elevator.ts#buildSettlementTicket` |
| Hold stamp | Hold, residue and traceability stamp the lot | `src/farmbench/engine/food-safety.ts#lotHoldActive` |
| Withdrawal | Arrival standstill and withdrawal stamp the animal | `src/farmbench/engine/livestock-sale-gate.ts#livestockLotWithdrawalBlock` |
| Standing | Blacklist and default stamp the counterparty | `src/farmbench/engine/buyer-standing.ts#getBuyerStanding` |
| Contract | Contract and delivery window stamp the obligation | `src/farmbench/engine/market-sale-paths.ts#contractSaleRefusal` |
| Machine | Condition and lien stamp the machine | `src/farmbench/engine/machinery.ts#machineSaleQuoteCents` |
| Ticket | Ticket and slot ids stamp the settlement | `src/farmbench/engine/elevator.ts#elevatorSettlementTicketId` |
| Custom work | Work-evidence id stamps the custom job | `src/farmbench/tools/registry/finance.ts#completedHarvestWorkEvidence` |
| Lien | Lien and lease state stamp the asset | `src/farmbench/engine/lender.ts#lienSaleGuard` |

Verdict: Pass

Evidence class: source-verified
