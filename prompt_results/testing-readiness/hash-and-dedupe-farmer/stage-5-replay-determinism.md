# Stage 5 - Replay determinism

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | Replay reads persisted snapshots and transcripts. |
| Reachable | Yes | `readSnapshotImpl` / `readLatestSnapshotImpl` and replay timeline builders. |
| Executed | Not re-probed | Runtime not re-probed. |
| Effective | Yes | Stored JSON and hash come from one canonical serialization (`snapshot-storage.ts:72-73`); reads re-verify (`parseSnapshotRow`). |
| Observable/recoverable | Yes | Tampered rows raise `STATE_HASH_MISMATCH`/`ROW_HASH_MISMATCH`. |
| Settled/durable | Yes | Content-addressed rows are idempotent on re-persist. |
| Repeatable/economical | Yes | Dedupe returns the same snapshot id for identical state. |

## Trace

- Tool/schema: persistence read APIs.
- Registration/availability: `run-store.ts` / `snapshot-storage.ts`.
- Handler: `readSnapshotImpl`, `parseSnapshotRow`.
- Engine mutation: none.
- Scheduler/Night caller: replay CLI and dashboard.
- Persisted state/invariants: `(run_id, tick, state_hash)` identity; canonical key ordering (`compareCodeUnits`, `canonical.ts:213-215`) makes identical state hash identically regardless of insertion order.
- Observation/alert: verification errors on read.
- Ledger/NAV: replay restores the same frame used for scoring.
- Source symbol: `src/farmbench/persistence/snapshot-storage.ts#readSnapshotImpl`, `src/farmbench/core/canonical.ts#compareCodeUnits`.
- Evidence class: source-verified.

## Result

Pass by construction. Replaying a deduplicated run reproduces identical hashes because the row content is canonical and content-addressed, and key ordering is locale-independent. Runtime equality was not re-probed.
