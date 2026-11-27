# Stage 4 — Event commit

**Design claim.** `lat.md/persistence-formats.md#Snapshot storage module`: events are appended through the same immutable path as ledger postings.

**Source-verified chain.** In `src/farmbench/persistence/snapshot-storage.ts#persistLedgerAndEvents`, the event loop is `:203-221`, structurally identical to the posting loop:
- insert `INSERT INTO events (run_id, event_id, start_tick, payload_json, row_hash) … ON CONFLICT (run_id, event_id) DO NOTHING` (`:174-178`);
- canonicalize `canonicalStringify(event)` (`:204`) and hash `sha256HexUtf8(payload)` (`:205`);
- on `changes === 0`, read existing row and compare `payload_json` and (when non-null) `row_hash`, throwing `event ${event.id} changed after commit` (`:209-219`).

Both loops share the same `hasRowHashes = readSchemaVersion(db) >= 10` gate (`:163`) and the final `writeWatermarks` (`:222-229`). The `events` table is created in migration v1 (`migrations.ts:39-46`) and gains `row_hash` in v10 (`migrations.ts:197-198`). Read-side verification is `readEventRows` (`:277-284`) → `parseEventRow` (`:258-264`) → `parseHashedRow` (`:233-248`), exposed as `store.readEventEvidence` (`run-store.ts:574-576`).

**What works.** Events are not advisory: they are written through the identical append/conflict/hash path and fail the commit on an in-place rewrite at the same id. `lat.md/persistence-formats.md` claim is accurate for fresh v10 stores.

**What is broken/missing.** Same two gaps as postings: (a) `existing.row_hash === null` skips the comparison (`:215-217`), so migrated pre-v10 events are not protected; (b) events before the event watermark are not revisited (`:159-160`, `:203`). No agent-facing tool exposes event row hashes.

**Fix.** Apply the same conflict-branch backfill/fail-closed change as postings, and add event hashes to a `get_integrity_status` tool.

**Evidence class:** source-verified. No runtime probe run.
