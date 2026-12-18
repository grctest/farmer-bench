# 02 - Replay and exactly-once

Prompt criteria 2-3: replay must not re-post an already committed ledger entry,
indemnity, wage or upkeep charge, and a pass interrupted before commit must be
applied once on replay, not skipped.

## Recovery granularity

Because there is no per-pass journal, the recovery unit is the phase. A crash
before the phase transaction commits re-runs the whole Night from the last
committed snapshot; a crash after it resumes from the committed Night. The
engine is deterministic (`src/farmbench/core/rng.ts#uniform` is stateless), so
re-running produces the same postings exactly once. Nothing partial is ever
visible, so there is no "lost pass" to skip.

This satisfies the intent of criteria 2-3 but not their literal wording
("journal entry before it mutates committed state").

## Double-commit probe

`/tmp/opencode/probe55.ts` committed the same phase twice with the same state
and the same transcript slice, simulating a replay after a crash between the
SQLite commit and the in-memory watermark update.

| Table | Rows after two commits | Behaviour |
|---|---|---|
| `day_log` | 1 | deduped by `(run_id, day, phase, tick, payload_json)` |
| `state_snapshot` | 1 | deduped by `(run_id, tick, state_hash)` |
| `ledger` | 1 | content-addressed `ON CONFLICT (run_id, posting_id) DO NOTHING` |
| `events` | - | same content-addressed rule |
| `transcript_entry` | **2** | plain `INSERT`, no dedupe key |

`src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl` reuses an
existing snapshot row, and `#persistLedgerAndEvents` (142-...) inserts ledger
and event rows with `DO NOTHING` plus a payload-equality guard. By contrast
`run-store.ts#appendTranscriptEntriesImpl` (1114-1136) always inserts.

## Checkpoint and truncate

`#checkpointRunImpl` (1139-1170) records the max ids of day log, snapshot and
transcript. `#truncateRunAfterImpl` (1173-1220) deletes rows past the checkpoint
(including memory/task/grid rows tied to the snapshot) and resets
`posting_watermark`/`event_watermark` to 0 so the next commit rescans the
possibly shorter arrays; ledger/event rows are intentionally retained because
they are content-addressed.

## Manifest and archive

`run-manifest.ts#verifyRunManifest` (107-165) recomputes `canonicalHash(state)`
and compares the catalog hash and run-mode provenance; missing/malformed files
return false while `STATE_HASH_MISMATCH` and I/O errors surface.
`archive.ts#verifyRunArchive` (252-259) rebuilds the tree and compares canonical
hashes instead of trusting the stored manifest.
