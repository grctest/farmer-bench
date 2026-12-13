# Stage 5 — Persistence

Do sections, entries and the archive survive a session persist/restore?

## Yes through the canonical state snapshot

`MemoryState` is part of `FarmState` (`sections`, optional `entries`, `scratchpad`,
optional `archive`, `archiveOverflowCount`; `engine/memory.ts:93-103`). On commit,
`persistence/snapshot-storage.ts#writeSnapshotImpl` serializes the whole state with
`canonicalStringify` and hashes it; on read, `parseSnapshotRow` recomputes the hash, rejects
a mismatch and runs `assertStateInvariants` (which includes `assertMemoryState`)
(`snapshot-storage.ts:328-350`; `engine/state/invariants.ts:129`, `296-372`). Restore is
`readSnapshotImpl` selecting `state_json` (`snapshot-storage.ts:352-377`). Sections,
structured entries, scratchpad, archive and overflow count therefore round-trip with the
state, and the archive is tamper-checked by the state hash.

## Defect: the dedicated memory table is write-only

`persistTasksAndMemory` also writes `memory_json` into `memory_snapshot` (and each work
order into `tasks`) (`snapshot-storage.ts:291-319`), but no code ever SELECTs from either
table - the only references are the INSERT here and DELETE statements
(`snapshot-storage.ts:44-57`; `persistence/run-store.ts:1088-1092`). Restore reads only
`state_snapshot.state_json`.

Consequences: duplicated storage that can drift from the authoritative snapshot with no
verification, and the doc's statement that memory "is persisted by `persistTasksAndMemory`"
is true only in the trivial sense that a redundant copy is written. It does not affect
correctness today. See M5.

**Fix:** either read `memory_snapshot.memory_json` on restore and verify it equals the
memory inside `state_json` (fail closed on mismatch), or stop writing the redundant tables
and keep `state_json` as the single persistence authority.

**Runtime not re-probed.**
