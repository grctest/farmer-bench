# Stage 2 - Version read

Trace `readSchemaVersion`; does it return the authoritative `PRAGMA user_version` on every path?

## Evidence matrix

| Gate | Status | Evidence class | Source |
| --- | --- | --- | --- |
| Exposed | Yes | source-verified | `snapshot-storage.ts:23` |
| Reachable | Yes | source-verified | 4 call sites |
| Executed | Yes | source-verified | each open and watermark read |
| Effective | Yes | source-verified | direct PRAGMA |
| Repeatable/economical | Yes | source-verified | cached statement |

## Stage trace

- Tool/schema: internal helper.
- Registration/availability: exported from `snapshot-storage.ts`.
- Handler: `statementsFor(db).get('PRAGMA user_version').get()` -> `{ user_version }` (`snapshot-storage.ts:23-27`).
- Engine mutation: none.
- Scheduler/Night caller: not applicable.
- Persisted state/invariants: consumed by `migrate` (`run-store.ts:822`), `assertCurrentSchema` (`860`), and watermark gates `>= 5` / `>= 10` (`snapshot-storage.ts:149,163`).
- Observation/alert: n/a.
- Source symbol: `src/farmbench/persistence/snapshot-storage.ts#readSchemaVersion`.
- Evidence class: source-verified.

## Assessment

It is the authoritative source: a single `PRAGMA user_version` read, no fallback or cached stale value. It does not itself compare against the supported maximum - that comparison lives in the callers (see FB11-L1).
