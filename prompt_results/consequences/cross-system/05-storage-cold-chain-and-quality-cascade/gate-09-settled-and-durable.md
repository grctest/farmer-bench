# Gate 09 — Settled and durable

Gate 9 requires that lot removal, energy and fee, cash, receivable, liability and NAV post once and survive replay.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Removal | Lot removal posts exactly once per sale/disposal | `src/farmbench/engine/food-safety.ts#lotConsumptionBlock` |
| Ticket id | Elevator ticket id makes settlement idempotent | `src/farmbench/engine/elevator.ts#elevatorSettlementTicketId` |
| Ledger | Ledger posting balances and posts once | `src/farmbench/engine/ledger.ts#postLedgerEntry` |
| Balance | Account balances reconcile cash, receivables and liabilities | `src/farmbench/engine/ledger.ts#accountBalanceCents` |
| NAV | NAV consumes the same settled truth | `src/farmbench/engine/scoring.ts#computeNav` |
| Forced NAV | Forced-liquidation NAV haircuts distressed closeouts | `src/farmbench/engine/scoring.ts#forcedLiquidationNav` |
| Invariants | State invariants hold across snapshots and replay | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |
| Hash | State hash detects replay divergence | `src/farmbench/engine/facade.ts#stateHash` |
| Snapshot | Snapshot write and parse preserve lot truth | `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl` |
| Donation id | Donation transfer ids prevent double gift settlement | `src/farmbench/engine/community.ts#deriveDonationTransferId` |

Verdict: Pass

Evidence class: source-verified
