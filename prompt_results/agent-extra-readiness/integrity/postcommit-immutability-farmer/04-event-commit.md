# Stage 4 — Event commit

The design guarantee applies to events as well as ledger postings (`lat.md/persistence-formats.md#Snapshot storage module`).

**What works (`source-verified`).** `persistLedgerAndEvents` writes events through the same loop as postings: `insertEvent` with `ON CONFLICT (run_id, event_id) DO NOTHING` (`snapshot-storage.ts:174-178`), `payloadHash` computed from `canonicalStringify(event)` (`:204-205`), conflict branch throws `event … changed after commit` (`:209-220`), and `writeWatermarks` advances `eventCount` with `postingCount` (`:222-229`). `readEventRows` (`:277-284`) verifies each row through `parseEventRow` → `parseHashedRow`.

**What is broken/missing.** Same legacy-NULL gap as postings: migrated pre-v10 event rows have NULL `row_hash` and bypass `parseHashedRow` (`:238-239`) and the conflict guard (`:215-217`). See F1.

**Fix.** Backfill event row hashes together with ledger hashes in the v10 migration branch. See F1 in `findings-and-fixes.md`.
