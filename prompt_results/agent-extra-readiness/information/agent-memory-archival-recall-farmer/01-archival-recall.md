# Stage 1 — Archival recall

## Question

Can each overwritten value be paged back with its reason and stamp via `paginateMemoryArchive`?

## Intended contract

`lat.md/agent-memory.md#Archival:27-33`: overwritten/deleted values are retained in append-only history and paged back linearly with reason, stamp and overflow count.

## Evidence

- **Source-verified:** `src/farmbench/engine/memory.ts#MemoryArchiveEntry:106-110` (section, entryId, value, reason, archivedAt) and `#paginateMemoryArchive:737-758` — filters by section/entry id **before** slicing (`:744-748`), returns `items`, `nextCursor` and cumulative `overflowCount` (`:751-757`). Live caller: `tools/registry/memory.ts#readMemory:265-273`, reached from `get_memory` (`:304-321`).
- **Source-verified:** archive writes funnel through `appendArchiveEntry:51-61` from `applyMemoryPatch:544-548` (overwrite/delete) and `clearScratchpad:650-659`.
- **Runtime-probed:** after 1,005 structured overwrites of `notes.audit`, `get_memory({section:'notes',entry_id:'audit',archive:true,cursor:0,limit:3})` returned entries `v5,v6,v7` each with `reason:'overwritten'`, `archivedAt:{yearIndex:0,day:1}`, `nextCursor:3`, `overflowCount:5`; tail page at cursor 997 returned `v1002,v1003,v1004`, `nextCursor:null`. Active value was `v1005`.

## Verdict

**Works.** Recall is exact, ordered, filtered and stamped. No finding at this stage.
