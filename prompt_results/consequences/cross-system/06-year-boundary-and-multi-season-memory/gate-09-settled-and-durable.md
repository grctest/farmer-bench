# Gate 09 — Settled and durable

Gate 9 requires that payables, receivables, fines and NAV post once across snapshots, replay and terminal payout.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Post once | Payables, receivables and fines post once | `src/farmbench/engine/ledger.ts#postLedgerEntry` |
| Balanced | Ledger balances with no double-post | `src/farmbench/engine/ledger.ts#assertLedgerBalanced` |
| Balances | Account balances reconcile cash and obligations | `src/farmbench/engine/ledger.ts#accountBalanceCents` |
| NAV | NAV uses one basis across the boundary | `src/farmbench/engine/scoring.ts#computeNav` |
| Terminal | Terminal payout and NAV cents use one basis | `src/farmbench/engine/state/nav.ts#navFor` |
| Terminal payout | Terminal settlement pays once | `src/farmbench/engine/scoring.ts#terminalSettlementPayout` |
| Hash | State hash detects snapshot divergence | `src/farmbench/engine/facade.ts#stateHash` |
| Snapshot2 | Snapshot write and parse preserve stamps | `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl` |
| Replay | Replay keeps the same settlement truth | `src/farmbench/persistence/snapshot-storage.ts#parseSnapshotRow` |
| Validity | Validity release reports boundary integrity | `src/farmbench/validity/gates.ts#validityReleaseReport` |

Verdict: Pass

Evidence class: source-verified
