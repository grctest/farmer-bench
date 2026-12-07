# Stage 2 - Snapshot identity

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `writeSnapshotImpl` is exported (`snapshot-storage.ts:62`). |
| Reachable | Yes | `run-store.ts` calls it on phase commits (`:345`, `:493`, `:1202`). |
| Executed | Not re-probed | Runtime not re-probed. |
| Effective | Yes (application level) | A `SELECT` on `(run_id, tick, state_hash)` reuses an existing row (`snapshot-storage.ts:77-82`). |
| Observable/recoverable | Yes | Existing id is returned, so derived timeline ids stay stable. |
| Settled/durable | Yes | Insert and dependent rows share the store transaction. |
| Repeatable/economical | Yes | Retries skip the insert. |

## Trace

- Tool/schema: internal persistence function.
- Registration/availability: exported and re-exported by `run-store.ts`.
- Handler: `writeSnapshotImpl(db, runId, state, gridSnapshots?)`.
- Engine mutation: none.
- Scheduler/Night caller: phase commit / nightly snapshot.
- Persisted state/invariants: row key is `(run_id, tick, state_hash)`; `state_json` and `state_hash` derive from one serialization (`snapshot-storage.ts:72-73`).
- Observation/alert: none.
- Ledger/NAV: snapshot is the scoring/replay frame.
- Source symbol: `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl`.
- Evidence class: source-verified.

## Result

Pass with a caveat. Dedupe is correct in the single-writer run directory, but the database index `idx_state_snapshot_dedup` is **not UNIQUE** (`src/farmbench/persistence/migrations.ts:199-200`). Uniqueness is enforced only by the preceding `SELECT` inside the write path, not by a constraint. See finding F-50-2.
