# Stage 6 - Snapshot read

Trace loading snapshots; does every read entry point call the migration/assert gate first?

## Evidence matrix

| Gate | Status | Evidence class | Source |
| --- | --- | --- | --- |
| Exposed | Yes | source-verified | `readSnapshotImpl`, `readLatestSnapshotImpl`, `readSnapshotStates` |
| Reachable | Yes | source-verified | RunStore reader methods |
| Executed | Not re-probed | - | runtime not re-probed |
| Effective | Partial | source-verified | gated at open, not at read |
| Observable/recoverable | Yes | source-verified | parse revalidates invariants |

## Stage trace

- Tool/schema: `RunStore` read methods.
- Registration/availability: public persistence.
- Handler: `readSnapshotImpl` (`snapshot-storage.ts:361-377`) -> `parseSnapshotRow`.
- Engine mutation: none.
- Scheduler/Night caller: not applicable.
- Persisted state/invariants: open path calls `assertCurrentSchema` (readonly) or `migrate` (writable) (`run-store.ts:305-311`).
- Observation/alert: `STATE_HASH_MISMATCH` / `INVALID_PERSISTED_DATA`.
- Source symbol: `src/farmbench/persistence/run-store.ts#readSnapshotStates`.
- Evidence class: source-verified.

## Assessment

Every read through the public `RunStore` is preceded by the open-time gate. The read functions themselves take a `Database` and do not re-assert the version, so the guarantee is a property of `openRunStore`, not of reading. This is acceptable for the public surface but leaves the row readers unguarded when reused directly (FB11-M1).
