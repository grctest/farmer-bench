# Watermark gate

## Scope

Confirm the v5 watermark gate is crossed only after migration; can a legacy row
bypass the `>= 5` check?

## What works

- `src/farmbench/persistence/snapshot-storage.ts#persistLedgerAndEvents`
  (line 159) reads `readSchemaVersion(db) >= 5` (line 166) before choosing
  whether to trust `run_meta.posting_watermark` / `event_watermark`. When the
  store is below v5 it rescans from index 0, and only writes watermarks when
  `hasWatermarks` is true. It separately gates per-row hashes with
  `readSchemaVersion(db) >= 10` (line 180).
- The migration path never trips the gate early:
  - v3 `backfillNormalizedRecords` runs while `user_version` is 2, so
    `hasWatermarks` is false and the full snapshot ledger/event arrays are
    rescanned.
  - v5 adds the watermark columns (default 0) and `backfillStateHashes`, without
    calling `persistLedgerAndEvents`.
  - After `openRunStore` returns, `user_version` is the latest (11), so
    subsequent commits use the watermark cursor.
- Because `openRunStore` migrates before handing out a writable handle, a legacy
  row cannot be read/committed under a `>= 5`-gated path without first being
  migrated.

## Can a legacy row bypass the `>= 5` check?

No.

- The only reachable read/commit paths attach to a `RunStore` from
  `openRunStore`, which is migrated.
- The direct-`Database` helpers (`readSnapshotImpl`, `writeSnapshotImpl`,
  `persistLedgerAndEvents`) are not imported anywhere except `run-store.ts`
  (`rg snapshot-storage src tests` shows only `run-store.ts`).
- The watermark reset on rollback (`truncateRunAfterImpl` sets both watermarks
  to 0) also forces a rescan, so a shrunk array cannot leave stale cursors.

## Evidence

- `source-verified`: `snapshot-storage.ts:159-230`, `run-store.ts:899-935`,
  `run-store.ts` truncate/reset watermarks.
- `runtime-probed` (Probe B): after v4→v11 migration the watermarks start at 0
  and the first commit produces `{postingCount:1, eventCount:0}` with
  `ledgerRows=1` matching `expectedPostings=1`.

## Fix

- None required for behaviour. (If a future change lets a caller construct a
  `Database` directly and call `persistLedgerAndEvents`, the version read keeps
  the legacy rescan correct; no guard needed.)

