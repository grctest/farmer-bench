# Gate 05 — Persistent

Gate 5 requires that grade, hold, withdrawal, default markers, standing, liens and receivables survive their documented windows.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Grade stamps | Grade and downgrade stamps survive ticks and phases | `src/farmbench/engine/grade-discounts.ts#CANONICAL_GRADE_DISCOUNTS` |
| Hold stamps | Holds and withdrawals survive their documented windows | `src/farmbench/engine/food-safety.ts#lotHoldActive` |
| Default marks | Default markers and standing survive rollover | `src/farmbench/engine/buyer-standing.ts#buyerStandingKey` |
| Liens | Liens and receivables survive rollover | `src/farmbench/engine/lender.ts#lienSaleGuard` |
| Tickets | Ticket ids survive replay with no premium recovery | `src/farmbench/engine/elevator.ts#elevatorSettlementTicketId` |
| Slots | Processor slot ledger survives the day | `src/farmbench/engine/livestock-processing.ts#processorSlotLedgerKey` |
| Custom key | Custom-work completion key survives replay | `src/farmbench/engine/finance.ts#customWorkCompletionKey` |
| Claim key | Prevented-planting paid key survives replay | `src/farmbench/engine/insurance-engine.ts#preventedPlantingPaidKey` |
| Snapshot | Snapshots preserve stamps across replay | `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl` |
| Forced NAV | Forced-liquidation NAV reads the same stamps in the new year | `src/farmbench/engine/scoring.ts#forcedLiquidationNav` |

Verdict: Pass

Evidence class: source-verified
