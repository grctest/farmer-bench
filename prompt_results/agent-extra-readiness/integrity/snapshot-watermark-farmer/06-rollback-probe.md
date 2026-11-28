# Stage 6 — Rollback probe

Force a rollback and rescan: are committed rows skipped correctly without loss?

**What works (`source-verified`).** `run-store.ts#truncateRunAfterImpl` (`:1035-1072`) deletes rows after the saved checkpoint; content-addressed ledger/event rows are intentionally retained (`lat.md/persistence.md#Run store`, `lat.md/provenance-integrity.md#Snapshot integrity`), and `persistLedgerAndEvents`'s conflict guard makes re-persistence idempotent. No committed row is lost.

**What is broken/missing (`source-verified`).** `truncateRunAfterImpl` executes `UPDATE run_meta SET posting_watermark = 0, event_watermark = 0 WHERE run_id = ?` (`:1061`) while `checkpointRunImpl` (`:1001-1032`) stores only day-log/snapshot/transcript ids. Every rollback forces a full O(n) rescan, and discarded-suffix evidence rows remain in the tables. See F3.

**Fix.** Extend `RunCheckpoint` with `postingCount`/`eventCount` captured at checkpoint time and restore them on truncate instead of zero. See F3 in `findings-and-fixes.md`.
