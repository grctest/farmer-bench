# Stage 4 — Event commit

**Lens question:** are events, not just ledger postings, written through the same immutable append
path? Can an event be rewritten or removed after commit?

**Evidence label:** source-verified.

## Contract

- [[lat.md/persistence-formats.md#Snapshot storage module]]: `persistLedgerAndEvents` appends both
  ledger and event records and rejects a post-commit edit to either.
- [[lat.md/persistence.md#Run store]]: `state_hash` and the posting/event watermarks are added in
  migration v5; v10 adds per-row ledger/event hashes.
- [[lat.md/events-markets.md#Events]]: event records persist both ends of their window
  (`startTick`, `expiresAtTick`); staging is derived from the tick, not written back into the event.

## Implementation trace

1. Writers: `src/farmbench/engine/events.ts` appends events at line 397
   (`armCatalogEvent` → `events: [...state.events, event]`) and line 1033
   (`createEventSystem` → `events: [...state.events, ...triggered]`). A repository search for
   `events.filter/slice/map` assignments on `state.events` finds only read-side locals; there is no
   removal or rewrite of a state event.
2. `persistLedgerAndEvents` event loop (`snapshot-storage.ts:203–221`) mirrors the posting loop:
   `eventStart` from the watermark, `ON CONFLICT (run_id, event_id) DO NOTHING`, then a payload and
   row-hash equality check that throws `event <id> changed after commit`.
3. Reader: `readEventRows` (lines 287–294) → `parseEventRow` → `parseHashedRow`.
4. Sequenced evidence reader: `run-store.ts#readEventEvidenceWithSeqImpl` (lines 910–942) selects
   `rowid, payload_json, row_hash` ordered by rowid, verifies each digest, and returns
   `{ seq, event }`; it feeds `timeline` and the dashboard replay frame view.
5. Retention: `truncateRunAfterImpl` retains events; no DELETE targets the events table outside
   rollback of snapshots (which does not touch events).

## What works

- Events use exactly the same insert-only, conflict-checked path as postings. There is no separate
  weaker event writer.
- `event_id` is the primary key, so a re-append of the same event id can never overwrite content.
- The read paths (plain and sequenced) recompute the digest and throw `ROW_HASH_MISMATCH` on
  mismatch, blocking the read.
- Event lifecycle (`watch → warning → onset → active → resolved`) is computed from ticks
  (`events.ts#stageForTick`, lines 1331–1352), so staging needs no mutation of the stored record.
- The market-rhythm notice writer dedupes by id instead of appending twins
  (`lat.md/events-markets.md#Market report rhythm`).

## What is broken or missing

1. **Same watermark-suffix limitation as postings.** A pre-watermark event rewritten in state is
   never compared (`snapshot-storage.ts:159–160`, `203–221`). (Finding F3.)
2. **`start_tick` is outside the row digest.** `row_hash` covers `payload_json` only
   (`snapshot-storage.ts:205–207`), while the column is written from `event.startTick`
   (`migrations.ts:195–196`). The `event_id` column is likewise not compared with the payload's
   `id`. Today `readEventEvidenceWithSeqImpl` does not select `start_tick`, so the column is
   currently unused on read — which makes it a dormant inconsistency rather than an active
   misdirection. (Finding F4.)
3. **No cross-check between event rows and snapshot state.** `readEventRows` proves each row is
   internally consistent, not that the set equals `state.events` at any snapshot. A missing or
   extra event row (for example from a retained branch) is invisible. (Finding F3.)
4. **Post-commit conflict throws a plain `Error`** (line 218), not a typed integrity error.
   (Finding F8.)

## Fix

- Apply the F3 fix to both loops (full-prefix comparison or a rolling chain digest, plus a
  read-side set reconciliation).
- Include `start_tick`/`event_id` in the digest or verify them against the decoded payload on
  read.
- Throw `PersistedDataError('ROW_HASH_MISMATCH', ...)` from the conflict branch.
