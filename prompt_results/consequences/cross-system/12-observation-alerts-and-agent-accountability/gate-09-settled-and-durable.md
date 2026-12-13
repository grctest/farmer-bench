# Gate 9 — Settled and durable

Outcomes post once under dedup and replay; notice ids are unique and standing/NAV reconcile. Evidence class: **source-verified**; replay not re-probed.

| Settlement | Once mechanism | Evidence |
|---|---|---|
| Recovery cash from an alerted tool | each tool's once key or entity consumption (repair, treatment, drying, disposal, insurance) | see audits 07-11 verification tables; `ledger.ts#postOnceKeyedLedgerEntry`, `#postLedgerEntry` onceKey |
| Night liabilities | per-day/per-year stamps (`waste_notice_fine`, `spill-penalty`, `upkeep_accrual_tick`) | `waste-system.ts`, `finance-upkeep.ts` |
| Notice ids | `uniqueNoticeId` suffixes repeats; `stableNoticeId` derives from event key | `core/ids.ts`; `invariants-notice-dedup.ts#assertNoticeStableIdReemission` (opt-in) |
| Standing | bounded writer per counterparty | `reputation.ts#adjustReputation`, `buyer-standing.ts#recordBuyerSale` |
| NAV | pure projection | `scoring.ts#computeNav` |
| Snapshots | content-hashed, deduped, re-verified | `snapshot-storage.ts#writeSnapshotImpl`, `#parseSnapshotRow` |

Replaying a warning-generating event and its recovery does not re-post because the recovery's own once key is in the journal, independent of whether the alert was shown. The alert list itself is derived, not persisted, so it cannot double-count.

## Verdict

Gate 9 passes.
