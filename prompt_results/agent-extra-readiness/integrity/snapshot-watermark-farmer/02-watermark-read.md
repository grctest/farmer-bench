# Stage 2 — Watermark read

**Design claim.** `lat.md/persistence-formats.md#Snapshot storage module`: `readWatermarks` manages append cursors; the prompt asks whether it is the authoritative cursor source.

**Source-verified implementation.** `src/farmbench/persistence/snapshot-storage.ts#readWatermarks` (`:111-126`) runs
`SELECT posting_watermark, event_watermark FROM run_meta WHERE run_id = ?` via the statement cache (`statementsFor(db)`, `:115-117`) and returns `{postingCount: row?.posting_watermark ?? 0, eventCount: row?.event_watermark ?? 0}` (`:122-125`). The columns are created in migration v5 (`migrations.ts:117-124`).

**Live callers (exhaustive grep).** The only caller in `src/` is `persistLedgerAndEvents` at `snapshot-storage.ts:150-152`, gated by `hasWatermarks = readSchemaVersion(db) >= 5` (`:149`). It is not called from any tool, observer, or run-store read path. So it *is* the authoritative source for the writer, but it is not exposed for verification.

**What works.** A single reader/writer pair owns the cursor; no second divergent copy exists in `FarmState`. `truncateRunAfterImpl` also reads/writes the same columns (see Stage 6).

**What is broken/missing.** (a) No agent-facing read. (b) On a pre-v5 store, `persistLedgerAndEvents` substitutes `{postingCount: 0, eventCount: 0}` (`:152`), which is correct because migrations v3 backfills rows and v5 backfills hashes — but a read path that skipped migration would see no cursor at all. `openRunStore` guarantees migration before any handle is returned (`run-store.ts:295-304`), so this is a latent rather than live defect.

**Fix.** Expose `readWatermarks` through the integrity tool and assert in `persistLedgerAndEvents` that `hasWatermarks` agrees with `readSchemaVersion(db)` at commit time.

**Evidence class:** source-verified.
