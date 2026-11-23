# Stage 5 — Watermark gate

## Question

Is the v5 `>= 5` watermark gate crossed only after migration, and can a legacy row bypass it by taking a read path that skips migration?

## Intended contract (docs)

`lat.md/persistence-formats.md#Snapshot storage module` (line 47): "`[[src/farmbench/persistence/snapshot-storage.ts#readSchemaVersion]]` gates the legacy full scan before migration v5 added watermarks." The suspected seam (section 4): "a legacy row bypasses the v5 watermark gate or a newer schema is accepted — `readSchemaVersion` gates watermarks at `>= 5`, so a read path that skips migration can load pre-v5 rows without the gate."

## What works

- **The gate is a single, correctly placed comparison.** `persistLedgerAndEvents` (`snapshot-storage.ts:134-198`) computes `const hasWatermarks = readSchemaVersion(db) >= 5` (line 141). When true it reads per-run append cursors (`readWatermarks`, `:103-118`) and slices `state.ledger.postings` / `state.events` from those cursors; when false it scans from zero. After the inserts it writes the new cursors (`:190-197`).
- **The v3 backfill path is correctly on the legacy side of the gate.** Migration v3 calls `backfillNormalizedRecords` *before* it sets `PRAGMA user_version = 3` (`run-store.ts:810-814`), so during backfill `readSchemaVersion(db) < 5` and the full scan runs. A v1→v9 migration therefore re-derives normalized rows from snapshot JSON rather than trusting a stale watermark. `tests/unit/persistence/run-store.test.ts:83-106` asserts the backfilled ledger/memory counts.
- **Watermark commits are append-only and idempotent.** `tests/unit/persistence/integrity.test.ts:130-186` proves re-committing identical state appends nothing, a new posting appends exactly one row, and the stored `posting_watermark`/`event_watermark` equal the state array lengths. The probe's 1460-tick season produced 1825 snapshots and a stable `user_version` of 9, so the gate did not regress mid-season.
- **Rollback safety holds.** `truncateRunAfterImpl` (`run-store.ts:1051-1063`) resets watermarks to 0 so a replayed state re-scans; a rollback cannot leave a watermark ahead of the arrays.

## What is broken or missing for an AI agent

- **The "read path that skips migration" is real but internal, not via the public store.** The row helpers `readSnapshotImpl`, `readLatestSnapshotImpl`, and `parseSnapshotRow` are exported from `snapshot-storage.ts` and take a raw `Database`; they contain no version check and no migration call. A caller importing them directly (outside the public barrel, `public/persistence.ts:40-44` exports only the facade) can load snapshot rows from a handle that was never migrated. The public `RunStore` methods happen to be safe only because `openRunStore` gated at construction.
- **`parseSnapshotRow` accepts a null hash as "genuinely old" without any version check.** `snapshot-storage.ts:242-258` treats `state_hash === null` as valid and recomputes it (comment at `:240`). After v5, `backfillStateHashes` should have eliminated nulls, but a raw-handle caller can present a pre-v5 row with a null hash and get a successfully parsed state — the gate is the hash, not the version.
- **There is no explicit per-read guard tying the `>= 5` decision to the schema version actually required.** If a store is opened at 9 and its `user_version` is later lowered to 1, `persistLedgerAndEvents` switches to the legacy full-scan branch on the next commit even though the tables are now v9 — the gate becomes a *mode switch*, not a rejection. Probe: `commitWhileLegacy: "commit succeeded"`.

## Fix

1. Make `assertSupportedSchema(db)` mandatory in `readSnapshotImpl`, `readLatestSnapshotImpl`, `parseSnapshotRow` callers, and `persistLedgerAndEvents` — reject any version outside `[1, MIGRATIONS latest]` rather than silently switching to the legacy branch.
2. Stop exporting raw row-level helpers from `snapshot-storage.ts`, or wrap them so they cannot be called with an unmigrated `Database`; keep `openRunStore` as the only construction path and re-check per operation (stage 2).
3. Treat a null `state_hash` on a store whose version is `>= 5` as a `PersistedDataError`, reserving the recompute path for a verified migration backfill only.

## Evidence citations

`src/farmbench/persistence/snapshot-storage.ts#persistLedgerAndEvents:134-198` (gate at `:141`), `#readWatermarks:103-118`, `#writeWatermarks:120-132`, `#parseSnapshotRow:242-258`, `#readSnapshotImpl:269-285`; `src/farmbench/persistence/run-store.ts#migrate:808-833`, `#truncateRunAfterImpl:1025-1073`; `tests/unit/persistence/integrity.test.ts#incremental phase commits:128-187`; `tests/unit/persistence/run-store.test.ts:83-106`; `--seed 1` probe fields `commitWhileLegacy`, `userVersionAtEnd`, `snapshotCount`.
