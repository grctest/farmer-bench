# Stage 5 — Persistence

**Question:** do sections, entries and the archive survive a session persist/restore?

**Contract:** `lat.md/agent-memory.md#Archival` — "Memory is persisted with the rest of the session state by `persistTasksAndMemory`, so a restored run keeps both sections and archive." `lat.md/persistence-formats.md` / `lat.md/engine-support.md#Memory and physics` cover snapshot storage, memory state and its persistence.

## What works (source-verified)

- `src/farmbench/persistence/snapshot-storage.ts#persistTasksAndMemory` (lines 301–329) writes `canonicalStringify(state.memory ?? { sections: {}, scratchpad: '' })` into `memory_snapshot` (lines 321–328). The full `state.memory` object is also part of the snapshot `state_json` via `writeSnapshotImpl` line 72 (`canonicalStringify(state)`), so sections, entries, scratchpad, archive and `archiveOverflowCount` are all serialized on every commit.
- `src/farmbench/persistence/snapshot-storage.ts#parseSnapshotRow` (lines 338–360) verifies the state hash and calls `assertStateInvariants`; `src/farmbench/engine/state/invariants.ts#assertMemoryState` (lines 371–449) bounds entries, scratchpad, archive length, validates each archive entry's `section`/`entryId`/`value`/`archivedAt`/`reason`, and checks the non-negative overflow count. A corrupted archive therefore fails closed on restore.
- `src/farmbench/persistence/persisted-json.ts#parsePersistedState` accepts `state.memory` as a record and checks `sections`/`archive` shapes (lines 130–138, strict mode 179–185).
- Restore reads `state_json` (`snapshot-storage.ts#readSnapshotImpl`/`#readLatestSnapshotImpl`, lines 363–387) via `run-store.ts` (lines 396, 591, 431), so the whole memory object returns with the farm state. In-session rollback uses `src/farmbench/runner/session-snapshot.ts#snapshotSessionMutable`/`#restoreSessionMutable`, which restore the `run` object (and thus `state.memory`) wholesale (lines 90–106).
- `archiveOverflowCount` is cumulative across patches: `applyMemoryPatch` computes it from the prior value (memory.ts lines 627–636) and `clearScratchpad` does likewise (lines 666–672); neither resets it.

## What is broken or missing

- **LOW — archive size is unbounded by bytes** (prior F3): up to 1,000 entries of up to 4,000 chars each are re-serialized into both `state_json` and `memory_snapshot` on every commit, so a long run's snapshots can grow by megabytes. Count-bounded but not size-bounded.
- **INFO — the scratchpad value that a patch overwrites is never archived** (F3 in findings-and-fixes.md), so by design it cannot survive a restore even though the rest of memory does.
- No defect was found in the persist/restore wiring itself: memory is authoreditatively restored from `state_json`, and `memory_snapshot` is a companion normalized read model (both written together by `persistTasksAndMemory`).

## How to fix

- Add a byte/character budget to `src/farmbench/engine/memory.ts#appendArchiveEntry` so persisted archive size is bounded by both count and bytes; mirror the budget in `get_memory`'s description and in `lat.md/agent-memory.md#Archival`.
- No change needed to `persistTasksAndMemory` for correctness; if a byte budget is added, no serialization change is required because the whole object is already persisted.

## Evidence

- source-verified: `snapshot-storage.ts` lines 62–107, 301–329, 338–387; `run-store.ts` lines 396, 431, 591, 1105–1109; `session-snapshot.ts` lines 90–134; `invariants.ts` lines 371–449; `persisted-json.ts` lines 130–138, 179–185; `memory.ts` lines 46, 53–64, 627–636, 666–672.
- committed-doc: `lat.md/agent-memory.md#Archival`, `lat.md/persistence-formats.md`, `lat.md/engine-support.md#Memory and physics`.
