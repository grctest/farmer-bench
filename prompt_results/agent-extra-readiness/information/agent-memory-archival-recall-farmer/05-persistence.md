# Stage 5 — Persistence

Question: do sections, entries and the archive survive a session persist/restore?

## What works

- `src/farmbench/persistence/snapshot-storage.ts#persistTasksAndMemory` writes `canonicalStringify(state.memory ?? { sections: {}, scratchpad: '' })` into `memory_snapshot`, and the same `memory` object is part of the snapshot `state_json`, so sections, entries, scratchpad, archive and overflow count are all persisted (source-verified, lines 301–327).
- `parseSnapshotRow` re-verifies the state hash and runs `assertStateInvariants`, whose memory check bounds entries, scratchpad and archive, before a restored state is trusted.
- On restore, the memory object is loaded with the rest of `FarmState`; `archiveOverflowCount` keeps accumulating across patches (never reset in `applyMemoryPatch`).

## What is broken or missing

- Nothing beyond F1: the scratchpad value that a patch overwrites is not in the archive, so it cannot survive by design.
- Archive size can approach 1,000 entries × up to 4,000 chars for legacy section values, so snapshots can grow by megabytes; bounded, but worth a size budget (low).

## Evidence

- Source-verified: `snapshot-storage.ts` lines 301–327; `invariants.ts` memory checks.
