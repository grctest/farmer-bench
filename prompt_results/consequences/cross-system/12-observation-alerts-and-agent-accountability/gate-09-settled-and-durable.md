# Gate 09 — Settled and durable

Outcomes post once under dedup and replay while notice ids stay unique and standing plus NAV reconcile.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Cash once | recovery cash posts once | src/farmbench/engine/ledger.ts#postLedgerEntry |
| Balance proof | ledger asserted balanced | src/farmbench/engine/ledger.ts#assertLedgerBalanced |
| Notice uniqueness | ids unique per event | src/farmbench/core/ids.ts#uniqueNoticeId |
| NAV reconcile | standing plus NAV reconcile | src/farmbench/engine/scoring.ts#computeNav |
| Snapshot proof | outcomes survive snapshots | src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl |
| Hash proof | hash covers outcomes | src/farmbench/engine/facade.ts#stateHash |
| Replay proof | replay reproduces postings | src/farmbench/engine/facade.ts#stateHash |
| Parity proof | prompt parity measured | src/farmbench/validity/disclosure.ts#promptParityGate |
| Custom-work once | duplicate completion blocked | src/farmbench/engine/finance.ts#isCustomWorkSettled |
| Forced sale proof | liquidation reads same truth | src/farmbench/engine/scoring.ts#forcedLiquidationNav |

Verdict: Pass

Evidence class: source-verified
