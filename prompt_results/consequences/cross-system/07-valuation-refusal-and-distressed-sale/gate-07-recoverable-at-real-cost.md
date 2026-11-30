# Gate 07 — Recoverable at real cost

Gate 7 requires that regrade, test, cleanout, wait-out, repair and appeal are reachable, bounded and charged once.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Regrade | Paid regrade and residue test clear only the real gate | `src/farmbench/engine/specialty-contracts.ts#contaminationDowngrade` |
| Cleanout | Paid cleanout restores deliverability with history kept | `src/farmbench/engine/specialty-contracts.ts#cleanoutComplete` |
| Wait-out | Waiting out withdrawal clears only expiry, not grade history | `src/farmbench/engine/livestock-sale-gate.ts#livestockLotWithdrawalBlock` |
| Repair | Machine repair reprices condition without erasing history | `src/farmbench/engine/machinery.ts#machineSaleQuoteCents` |
| Appeal | Standing appeal restores terms at cost | `src/farmbench/engine/buyer-standing.ts#getBuyerStanding` |
| Lien release | Lien release unlocks sale only after record | `src/farmbench/engine/lender.ts#recordLienRelease` |
| Slot once | Processor slots book once per ledger key | `src/farmbench/engine/livestock-processing.ts#processorSlotLedgerKey` |
| Custom once | Custom-work completion posts once per evidence key | `src/farmbench/engine/finance.ts#customWorkCompletionKey` |
| Settled check | Settled check makes retries a no-op | `src/farmbench/engine/finance.ts#isCustomWorkSettled` |
| Reputation once | Reputation applies once per ticket by assertion | `src/farmbench/engine/elevator.ts#elevatorSettlementWithReputation` |

Verdict: Pass

Evidence class: source-verified
