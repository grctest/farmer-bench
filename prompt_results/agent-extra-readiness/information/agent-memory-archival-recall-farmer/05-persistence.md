# 5. Persistence

## Scope

Do sections, entries and the archive survive a session persist/restore?

Contract: `lat.md/agent-memory.md#Archival`,
`lat.md/persistence.md`, and
`src/farmbench/persistence/snapshot-storage.ts#persistTasksAndMemory`.

## What the contract says

Memory is written with the rest of the session state by
`persistTasksAndMemory`, so a restored run keeps both sections and the archive.
In source, `persistTasksAndMemory` inserts `canonicalStringify(state.memory ??
{sections:{}, scratchpad:''})` into `memory_snapshot` on every snapshot
(`src/farmbench/persistence/snapshot-storage.ts#persistTasksAndMemory`), and is
called from the snapshot writer used by `commitPhase` (right-hand caller chain:
`commitSessionPhase` → `store.commitPhase` → `writeSnapshot` →
`persistTasksAndMemory`).

## What actually happens (seed 1)

`probes/probe-04-persistence.seed1.ts` creates a real SQLite run store in a temp
directory, commits a seed-1 session with `runId`, writes legacy + structured
memory and a delete, then calls `end_phase` (which commits a snapshot) and
recovers:

| Check | Observed |
|---|---|
| `memory_snapshot` row written | yes (`memory_json`) |
| Section `plans` persisted | `"legacy plan"` |
| Structured entry `plans.p1` persisted | `{text: "second"}` |
| Archive persisted | 2 entries: `p1` `overwritten` and `p2` `deleted`, both stamped day 1 |
| Snapshot state carries memory | yes (`store.readSnapshotStates(runId)`) |
| Session restored from latest snapshot | `get_memory` returns `plans` and archive length 2 |
| Handler archive page on restored state | `OK`, 2 items |

Persist/restore is complete: sections, structured entries and the archive all
round-trip through the run store, and `archiveOverflowCount` is part of the same
`memory` object (so it persists with it; the overflow probe shows the field is
carried on the state returned by `applyMemoryPatch`).

## Status

- Evidence: `source-verified` + `dispatcher-probed` (`probe-04`).
- Outcome: **Works** — the archive is persisted with sections and entries and
  survives restore.
