# Stage 1 - Orientation

Read the persistence docs; does the agent see the store's current schema version and the latest supported version?

## Evidence matrix

| Gate | Status | Evidence class | Source |
| --- | --- | --- | --- |
| Exposed | Partial | source-verified | `readSchemaVersion` exported from snapshot-storage |
| Reachable | Yes internally | source-verified | `run-store.ts:822,860` |
| Executed | Yes | source-verified | on every open |
| Effective | Yes at open | source-verified | compared against `MIGRATIONS` last version |
| Observable/recoverable | Partial | source-verified | no agent-facing tool reports it |

## Stage trace

- Tool/schema: no public tool exposes the DB schema version.
- Registration/availability: `readSchemaVersion` is a persistence helper, not in the public persistence barrel.
- Handler: `readSchemaVersion(db)` returns `PRAGMA user_version` (`snapshot-storage.ts:23-27`).
- Engine mutation: none.
- Scheduler/Night caller: not applicable.
- Persisted state/invariants: `migrate` and `assertCurrentSchema` compute `latestVersion = MIGRATIONS[last].version` (`run-store.ts:823,861`).
- Observation/alert: errors thrown on mismatch name both versions.
- Source symbol: `src/farmbench/persistence/snapshot-storage.ts#readSchemaVersion`.
- Evidence class: source-verified.

## Assessment

The versions are available inside the persistence layer and mismatches are surfaced as `RangeError`s with both numbers. There is no tool through which the agent itself can query the store schema version, but the agent interacts through the store API, which enforces it. No defect; observability is indirect.
