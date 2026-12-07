# Stage: exactly-once posting

## Claim under test

"Replay does not re-post a ledger entry, indemnity, wage or upkeep charge already committed."

## Evidence matrix

| Axis | Evidence |
| --- | --- |
| Tool/schema | `RunStore.commitPhase` transaction; ledger/event append helper. |
| Registration/availability | `persistLedgerAndEvents` is called inside the commit path (`src/farmbench/persistence/snapshot-storage.ts:142-160`). |
| Handler | Night passes append postings to `state.ledger.postings` (pure fold). |
| Engine mutation | Postings are content-addressed with canonical sequence ids (`lat.md/persistence.md#Canonical state and persistence`). |
| Scheduler/Night caller | Phase commit persists only the suffix past the stored watermark. |
| Persisted state/invariants | `readWatermarks` reads `posting_watermark`/`event_watermark`; `writeWatermarks` stores the new counts (`snapshot-storage.ts:111-140`). If a rollback shrank the arrays below the watermark, the scan restarts at 0 (`snapshot-storage.ts:153-160`). |
| Observation/alert | Per-row hashes verified on read; `ROW_HASH_MISMATCH` on disagreement (`snapshot-storage.ts:267-289`, `parseHashedRow`). |
| Ledger/NAV | Snapshot writes dedupe on `(run_id, tick, state_hash)` (`snapshot-storage.ts:62-108`; `lat.md/persistence.md`). |
| Source symbol | `src/farmbench/persistence/snapshot-storage.ts#persistLedgerAndEvents`; `#readWatermarks`; `#writeWatermarks`. |
| Evidence class | source-verified |

## Trace

1. Commit computes how many postings/events are already persisted from the watermark.
2. Only the suffix is inserted; the watermark is advanced in the same transaction.
3. A crash before commit rolls back both rows and watermark together (single transaction).
4. A crash after commit leaves rows and watermark consistent; a retry sees the advanced
   watermark and inserts nothing.
5. `truncateRunAfter` resets watermarks to 0 so the rescan is idempotent rather than
   skipping.

## Verdict

Satisfied. Exactly-once posting is enforced by watermark + content-addressed rows, not by
a per-pass journal.
