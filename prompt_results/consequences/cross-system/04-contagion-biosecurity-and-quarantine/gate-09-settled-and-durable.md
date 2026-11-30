# Gate 09 — Settled and durable

Head/lot removal, fine, payable, and NAV post once and survive replay and year rollover.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public action | Single ledger writer | `src/farmbench/engine/ledger.ts#postLedgerEntry` |
| Schema | Snapshot write hashes commit | `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl` |
| Registration | Snapshot read validates digest | `src/farmbench/persistence/snapshot-storage.ts#parseSnapshotRow` |
| Handler | Invariants on read | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |
| Engine mutation | Mortality posts integer loss once | `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality` |
| Scheduler caller | Uncovered obligations post once | `src/farmbench/engine/finance/obligations-night.ts#postUncoveredObligation` |
| Persisted state | Cull settlement posts once | `src/farmbench/engine/livestock-processing.ts#cullSettlementCents` |
| Observation | Full-run scoring reconciles | `src/farmbench/engine/scoring.ts#scoreFarmRun` |
| Buyer gate | Forced-liquidation absorbs loss | `src/farmbench/engine/scoring.ts#forcedLiquidationNav` |
| Settlement | Bankruptcy from settled state | `src/farmbench/engine/scoring.ts#bankruptcyReason` |

Verdict: Pass. Evidence class: source-verified.
