# Gate 09 — Settled and durable

Gate 9 requires that ticket, lot, cash, receivable, liability and NAV post once and survive snapshots, replay and rollover.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Ticket id2 | Elevator ticket ids prevent double cash and removal | `src/farmbench/engine/elevator.ts#elevatorSettlementTicketId` |
| Slot ledger | Processor slot ledger prevents double head removal | `src/farmbench/engine/livestock-processing.ts#processorSlotLedgerKey` |
| Head guard | Already-removed guard prevents double value mint | `src/farmbench/engine/livestock-value.ts#headAlreadyRemovedFromLot` |
| Custom guard | Completion key and settled check prevent double income | `src/farmbench/engine/finance.ts#customWorkCompletionKey` |
| Cancel parity | Cancel parity holds single-cancel semantics | `src/farmbench/engine/scheduler/carry-over.ts#cancelParityKindForOrder` |
| Ledger2 | Ledger posts once and balances | `src/farmbench/engine/ledger.ts#postLedgerEntry` |
| NAV2 | NAV and forced NAV read the same settlement | `src/farmbench/engine/scoring.ts#computeNav` |
| Hash2 | State hash detects replay divergence | `src/farmbench/engine/facade.ts#stateHash` |
| Snapshot3 | Snapshots preserve ticket and ledger identity | `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl` |
| Reputation settle | Reputation terms settle once per ticket | `src/farmbench/engine/elevator.ts#applyReputationTermsToSettlement` |

Verdict: Pass

Evidence class: source-verified
