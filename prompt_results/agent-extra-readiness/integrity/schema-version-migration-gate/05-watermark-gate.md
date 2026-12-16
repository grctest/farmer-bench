# Stage 5 — Watermark gate

Question: confirm the v5 watermark gate is crossed only after migration; can a legacy row bypass the `>= 5` check?

## What works

- `persistLedgerAndEvents` reads `readSchemaVersion(db) >= 5` to decide whether watermarks exist; below 5 it uses zero counts and performs a full scan, and inserts without row hashes (source-verified, `snapshot-storage.ts` lines 147–180).
- Because the only production way to obtain the `db` is `openRunStore`, which migrates a writable store to the latest version before returning, the gate is always true in a live run. The legacy branch exists for tests and for migration-time replay of old stores.
- A rollback below the watermark triggers a rescan from zero, not a skip.

## What is broken or missing

- The `db` parameter is a raw `Database`; `persistLedgerAndEvents` (and other storage exports) can be called on a connection opened without the migration gate, and the `>= 5` fallback would then read pre-v5 rows with the new code. This is a low-severity encapsulation gap (F1); no production caller does it.

## Evidence

- Source-verified: `snapshot-storage.ts` lines 141–180; `run-store.ts#openRunStore`.
