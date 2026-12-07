# Stage 3 - Legacy-store probe

Open a pre-v5 store; do forward migrations run to the latest version before any snapshot is read?

## Evidence matrix

| Gate | Status | Evidence class | Source |
| --- | --- | --- | --- |
| Exposed | Yes | source-verified | `openRunStore` writable path |
| Reachable | Yes | source-verified | `run-store.ts:310` |
| Executed | Yes | committed-artifact | `tests/unit/persistence/run-store.test.ts:30,114` |
| Effective | Yes | source-verified | `migrate` loops in order |
| Settled/durable | Yes | source-verified | each migration in a transaction |

## Stage trace

- Tool/schema: `openRunStore(path)` (writable).
- Registration/availability: public persistence.
- Handler: `migrate(db)` before any reader is returned (`run-store.ts:307-311`).
- Engine mutation: none.
- Scheduler/Night caller: not applicable.
- Persisted state/invariants: `migrate` reads version, rejects future, applies each `migration.version > version` (`run-store.ts:821-856`); v3 backfills records, v5 backfills state hashes, v8 backfills opening states, each with `PRAGMA user_version` set inside the same transaction.
- Observation/alert: failures abort open and close the db (`run-store.ts:312-323`).
- Source symbol: `src/farmbench/persistence/run-store.ts#migrate`.
- Evidence class: source-verified + committed-artifact test.

## Assessment

Fully functional. A legacy store is migrated to the latest version before the store object is returned, so no snapshot read can precede migration on this path.
