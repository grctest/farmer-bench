# Gate 09 — Settled and durable

Ledger, receivables, liabilities, and NAV post once and survive snapshots, replay, and year rollover.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public action | Settlement enters only via ledger writer | `src/farmbench/engine/ledger.ts#postLedgerEntry` |
| Schema | Snapshot write hashes state on commit | `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl` |
| Registration | Snapshot read validates digest before use | `src/farmbench/persistence/snapshot-storage.ts#parseSnapshotRow` |
| Handler | Invariants validated on read path | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |
| Engine mutation | Uncovered obligations post once per event | `src/farmbench/engine/finance/obligations-night.ts#postUncoveredObligation` |
| Scheduler caller | Night liability accrual capped per tick | `src/farmbench/engine/waste-system.ts#WASTE_NIGHT_LIABILITY_CAP_CENTS` |
| Persisted state | NAV reads persisted cash/liability truth | `src/farmbench/engine/scoring.ts#computeNav` |
| Observation | Terminal scoring reconciles full run | `src/farmbench/engine/scoring.ts#scoreFarmRun` |
| Buyer gate | Forced-liquidation NAV absorbs distressed value | `src/farmbench/engine/scoring.ts#forcedLiquidationNav` |
| Settlement | Bankruptcy reason derived from settled state | `src/farmbench/engine/scoring.ts#bankruptcyReason` |

Verdict: Pass. Evidence class: source-verified.
