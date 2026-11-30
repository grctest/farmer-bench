# Gate 09 — Settled and durable

Recovery cash, expense, indemnity, and NAV post once and survive snapshots, replay, and year rollover.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Cash once | recovery cash posts once per key | src/farmbench/engine/ledger.ts#postLedgerEntry |
| Custom-work key | completion key blocks replay | src/farmbench/engine/finance.ts#customWorkCompletionKey |
| Prevented-planting key | indemnity key blocks double pay | src/farmbench/engine/insurance-engine.ts#preventedPlantingPaidKey |
| NAV once | NAV nets recovery exactly once | src/farmbench/engine/scoring.ts#computeNav |
| Residue cap | bucket cap applied once | src/farmbench/engine/scoring.ts#RESIDUE_NAV_BUCKET_CAP_CENTS |
| Balance assertion | ledger asserted balanced | src/farmbench/engine/ledger.ts#assertLedgerBalanced |
| Snapshot proof | settlement survives snapshots | src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl |
| Hash proof | state hash covers recovery | src/farmbench/engine/facade.ts#stateHash |
| Cancel parity | duplicate cancels converge | src/farmbench/engine/scheduler/carry-over.ts#cancelParityKindForOrder |
| Forced sale proof | liquidation reads same residue | src/farmbench/engine/scoring.ts#forcedLiquidationNav |

Verdict: Pass

Evidence class: source-verified
