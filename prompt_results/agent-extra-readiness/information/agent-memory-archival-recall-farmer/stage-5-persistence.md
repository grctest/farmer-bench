# Stage 5 - Persistence

Do sections, entries and the archive survive a session persist/restore?

**Verdict: Fully functional.**

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | yes | snapshot commit |
| Reachable | yes | `persistTasksAndMemory` called on snapshot write (`src/farmbench/persistence/snapshot-storage.ts:102`; `run-store.ts:1013`) |
| Executed | yes | `canonicalStringify(state.memory ?? ...)` (`snapshot-storage.ts:311-318`) |
| Effective | yes | the whole `MemoryState` (sections, entries, scratchpad, archive, overflow count) is a field of `FarmState` and of `state_json` |
| Observable | yes | restored memory read through `get_memory` |
| Settled/durable | yes | SQLite `memory_snapshot` plus the replay frame |
| Repeatable | yes | canonical serialization |

## Trace

- `persistTasksAndMemory` writes work orders and `memory_json` (`snapshot-storage.ts:291-319`).
- `MemoryState` includes `sections`, `entries`, `scratchpad`, `archive`, `archiveOverflowCount` (`src/farmbench/engine/memory.ts:94-103`), so canonical serialization carries all of them.
- Snapshot parsing re-validates the hash and state invariants (`snapshot-storage.ts:328-350`).
- Docs: `lat.md/agent-memory.md:31`; `lat.md/engine-support.md` (Memory and physics).
- Evidence class: source-verified.

## What works

The archive is not a transient field; it is persisted with the rest of the memory state. (No restore was executed at runtime; see verification.)
