# Gate 9 - Settled and durable

**Verdict: PASS**

- Evidence class: source-verified.
- Ledger: `src/farmbench/engine/ledger.ts#postLedgerEntry` (balanced, monotonic ids), `#accountBalanceCents`, `#assertLedgerBalanced`.
- Once-only: `#postOnceKeyedLedgerEntry`, `#hasLedgerOnceKey`; drying `src/farmbench/engine/drying.ts#dryerBatchOnceKey`; elevator ticket `src/farmbench/engine/elevator.ts#elevatorSettlementTicketId`.
- NAV: `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav`.
- Snapshot/replay: `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl`/`#parseSnapshotRow`.
- Energy/fee posts once, lot removal reconciles, and a retried elevator settlement is refused by ticket id before any ledger write (committed-artifact, `lat.md/marketing-channels.md`).
- Low note: `settleDueCollections` (`src/farmbench/engine/marketing-contracts.ts`) posts scheduled collection cash without a ledger once-key; idempotency rests on removing the scheduled item in the same committed state write.
