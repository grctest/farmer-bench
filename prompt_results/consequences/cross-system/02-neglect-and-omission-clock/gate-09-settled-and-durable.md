# Gate 09 — Settled and durable

Fine, repair, mortality, and sale postings occur once and survive snapshots, replay, and rollover.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public action | All settlement via single ledger writer | `src/farmbench/engine/ledger.ts#postLedgerEntry` |
| Schema | Snapshot write hashes on commit | `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl` |
| Registration | Snapshot read validates digest | `src/farmbench/persistence/snapshot-storage.ts#parseSnapshotRow` |
| Handler | Invariants validated on read | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |
| Engine mutation | Uncovered obligations post once | `src/farmbench/engine/finance/obligations-night.ts#postUncoveredObligation` |
| Scheduler caller | Night accrual capped per tick | `src/farmbench/engine/waste-system.ts#WASTE_NIGHT_LIABILITY_CAP_CENTS` |
| Persisted state | Waste accrual computed once per event | `src/farmbench/engine/waste-system.ts#wasteNightLiabilityAccrualCents` |
| Observation | Full-run scoring reconciles postings | `src/farmbench/engine/scoring.ts#scoreFarmRun` |
| Buyer gate | Cull settlement posts once | `src/farmbench/engine/livestock-processing.ts#cullSettlementCents` |
| Settlement | NAV absorbs loss exactly once | `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: Pass. Evidence class: source-verified.
