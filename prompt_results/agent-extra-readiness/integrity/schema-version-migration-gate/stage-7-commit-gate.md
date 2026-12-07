# Stage 7 - Commit gate

Trace committing a session phase; does a legacy or future store block the commit?

## Evidence matrix

| Gate | Status | Evidence class | Source |
| --- | --- | --- | --- |
| Exposed | Yes | source-verified | `commitPhase` |
| Reachable | Yes | source-verified | session commit |
| Executed | Not re-probed | - | runtime not re-probed |
| Effective | Yes | source-verified | store can only exist post-gate |
| Settled/durable | Yes | source-verified | transaction + WAL + FULL sync |

## Stage trace

- Tool/schema: `RunStore.commitPhase`.
- Registration/availability: public persistence.
- Handler: `commitPhaseImpl` inside `db.transaction` (`run-store.ts:498-519`).
- Engine mutation: writes snapshot + phase log + transcript.
- Scheduler/Night caller: phase advance.
- Persisted state/invariants: any handle came from `openRunStore`, which already migrated or asserted. Future stores cannot be opened at all.
- Observation/alert: open-time `RangeError`.
- Source symbol: `src/farmbench/persistence/run-store.ts#commitPhase`.
- Evidence class: source-verified.

## Assessment

Fully functional on the public path: a legacy store is migrated before the handle exists, and a future store cannot be opened, so a commit can never run against an unsupported schema. No row-level version check runs inside `commitPhase` itself, but none is needed given the open gate.
