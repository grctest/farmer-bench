# Gate 9 - Settled and durable

**Verdict: PARTIAL**

- Evidence class: source-verified.
- Durable: `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#accountBalanceCents`, `#assertLedgerBalanced`; `src/farmbench/engine/scoring.ts#computeNav`, `#scoreFarmRun`, `#terminalSettlementPayout`, `#bankruptcyReason`; `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl`/`#parseSnapshotRow`.
- Once-only across years: `src/farmbench/engine/finance/obligations-night.ts#postUncoveredObligation` (year-keyed), `src/farmbench/engine/credit.ts#applyOverdraftDistress` (once per crop year via marker), `src/farmbench/engine/insurance-engine.ts#preventedPlantingPaidKey`.
- **Gap F-06-01 (High, repeat)**: the disclosed compaction carry never posts, so NAV carries a different truth than the alert.
- **Gap F-06-02 (High, repeat)**: the missed collection never posts after the boundary.
- No duplicate posting at day 365 was found in the sampled obligations/lending passes.
