# Gate 9 - Settled and durable

**Verdict: PASS**

- Evidence class: source-verified.
- Outcomes post once under dedup and replay: `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#postOnceKeyedLedgerEntry`, `#hasLedgerOnceKey`; notice ids dedupe by `src/farmbench/core/ids.ts#uniqueNoticeId`/`#stableNoticeId`; idempotency at the dispatcher combines `callId` with a content hash of tool name, args, phase and round (`src/farmbench/runner/dispatcher.ts#invokeTool`).
- Standing and NAV reconcile from persisted postings: `src/farmbench/engine/scoring.ts#computeNav`, `#scoreFarmRun`; `src/farmbench/engine/buyer-standing.ts#getBuyerStanding`.
- Snapshots re-verify: `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl`/`#parseSnapshotRow`.
- The ignored-warning comparator settles the same state as the warned path; only the warning and paid recovery differ.
