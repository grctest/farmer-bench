# Stage 5 — Watermark gate

**Prompt stage:** confirm the v5 watermark gate is crossed only after migration; can a legacy row bypass the `>= 5` check?

**Verdict: the watermark mechanics work, but a legacy-shaped row does bypass the v5 hash guarantee.** Finding: [FB-SV-01](findings-and-fixes.md#fb-sv-01--high-a-null-state_hash-is-accepted-as-legacy-at-any-schema-version-so-the-v5-hash-gate-is-bypassable-on-every-snapshot-read); related: [FB-SV-05](findings-and-fixes.md#fb-sv-05--medium-append-watermarks-are-trusted-without-reconciling-against-the-rows-actually-in-ledgerevents).

## Evidence traced

**The gate.** `src/farmbench/persistence/snapshot-storage.ts#persistLedgerAndEvents` (142-230):

```ts
const hasWatermarks = readSchemaVersion(db) >= 5;          // line 149
const watermarks = hasWatermarks
  ? readWatermarks(db, runId)                              // 111-126
  : { postingCount: 0, eventCount: 0 };
const postingStart =
  state.ledger.postings.length < watermarks.postingCount
    ? 0 : watermarks.postingCount;                          // 155-160
...
const hasRowHashes = readSchemaVersion(db) >= 10;           // 163
```

The `ledger`/`events` inserts use the row-hash columns only at `>= 10` (164-183), verify an existing payload on conflict (190-201, 209-220), and `writeWatermarks` stores the new state lengths at `>= 5` (222-229).

**When the `< 5` branch is actually live.** After `openRunStore` returns, the version is always 10, so the legacy full scan can only run inside the v3 migration transaction, where `user_version` is still 2 (`run-store.ts`, 851-855 → `backfillNormalizedRecords`, 1094-1111). That is intentional: v3 backfills normalized rows before v5 adds the watermark columns.

**Rollback handling.** `RunStore.truncateRunAfter` (`run-store.ts`, 578-588) → `truncateRunAfterImpl` (1173-1220) deletes post-checkpoint rows and resets `posting_watermark`/`event_watermark` to 0 (1198-1210), so the next commit rescans; content-addressed inserts make that idempotent.

**The bypass.** The v5 migration backfills every `state_snapshot.state_hash` (`backfillStateHashes`, `run-store.ts`, 1025-1049). Afterwards, a NULL `state_hash` can only mean a lost or tampered digest. But `parseSnapshotRow` (`snapshot-storage.ts`, 338-360) treats NULL as "genuinely old store" regardless of the current version:

```ts
const stored = row.state_hash ?? null;
if (stored !== null && stored !== recomputed) { throw ... }   // 346-352
return { state, stateHash: stored ?? recomputed };            // 359
```

So a pre-v5-shaped row (NULL hash) loaded through `readSnapshotImpl` skips the v5 hash check entirely, in a fully migrated store. The sibling ledger/event reader does the opposite after v10: `parseHashedRow` (238-258) throws `ROW_HASH_MISMATCH` for a NULL digest. `tests/unit/persistence/integrity.test.ts` 98-151 and 153-181 set `state_hash = NULL` only together with state that already violates invariants, so the bypass is never exercised with valid shape.

**A second trust point.** `readWatermarks` is the only consumer of the stored cursors, and nothing reconciles a watermark against the actual row count. `truncateRunAfterImpl` resets it precisely because a stale cursor is unsafe, but a watermark ahead of the table (partial restore, deleted rows) silently suppresses re-persistence of the missing prefix (FB-SV-05).

## What works

- The `>= 5` / `>= 10` gates are read from the live schema version, never from a cached constant.
- The legacy scan is correct for v2–v4 layouts and is exercised during the v3 backfill.
- Watermarks are reset on rollback and advanced only from committed state lengths; conflicting payloads for an existing posting/event id throw.
- Post-v10 NULL ledger/event digests fail closed.

## What is broken

- The v5 `state_hash` guarantee is advisory on read: a NULL hash is accepted and replaced with a recomputed one (FB-SV-01).
- Watermarks are trusted without a count reconciliation (FB-SV-05).

## Fixes

1. Require a non-NULL `state_hash` when `readSchemaVersion(db) >= 5` in `readSnapshotImpl` (FB-SV-01).
2. Reconcile `posting_watermark`/`event_watermark` against the persisted row counts before slicing, and rescan from 0 when the table is behind (FB-SV-05).
