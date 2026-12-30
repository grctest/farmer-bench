# 3. Observable overflow

## Scope

Does forcing the archive past its limit drop the oldest values while
`archiveOverflowCount` surfaces the loss?

Contract: `lat.md/agent-memory.md#Archival`,
`src/farmbench/engine/memory.ts#MEMORY_ARCHIVE_ENTRY_LIMIT`,
`src/farmbench/engine/memory.ts#appendArchiveEntry`,
`src/farmbench/engine/memory.ts#paginateMemoryArchive`.

## What actually happens (seed 1)

`probes/probe-02-archive-overflow.seed1.ts` starts from `createRun({seed:'1'})`
and applies 1,005 legacy `plans` writes through `applyMemoryPatch`:

- Archived values generated: 1,004 (the first write has no predecessor).
- Retained: **1,000** (`MEMORY_ARCHIVE_ENTRY_LIMIT`).
- Dropped: **4**; `archiveOverflowCount` = **4**.
- Oldest retained `plan-4`, newest retained `plan-1003`.
- `paginateMemoryArchive(memory, 0, 25)`:
  `itemCount: 25, nextCursor: 25, overflowCount: 4`.
- Last page: `first: plan-979, last: plan-1003, nextCursor: null`.

So the engine drops oldest-first and accumulates/reports the overflow count
correctly, and cursor paging is gapless.

## Observability through the dispatcher

This is where the stage fails:

- `invokeTool(session, 'get_memory', { archive: true, cursor: 0, limit: 25 })`
  → `VALIDATION_ERROR` (`must NOT have additional properties`). An agent cannot
  page the archive or read `overflowCount`.
- `invokeTool(session, 'get_memory', {})` → `OK`, and its payload contains the
  **entire** `archive` array (1,000 entries in this probe,
  `includesWholeArchive: true`). That is the only reachable read path, so the
  loss is not silent only because the archive happens to be embedded in the
  default read, at the cost of loading every archived note into the prompt.
- Direct handler call
  `findTool('get_memory').invoke(state, { archive: true, cursor: 0, limit: 25 })`
  → `OK`, `itemCount: 25`, `overflowCount: 4`, `nextCursor: 25`.

The default read of the *whole* memory object is also a context-budget hazard:
after 1,000 overwrites, a single `get_memory {}` injects ~1,000 archived
records. Paging exists precisely to avoid this ("A run can therefore retrieve
old notes linearly without loading them into the active prompt on every turn",
`lat.md/agent-memory.md#Archival`), but its entry point is unreachable.

## Status

- Evidence: `source-verified` + `engine-probed` + `dispatcher-probed`
  (`probe-02`).
- Outcome: **Engine works; agent visibility fails** — the overflow count is
  computed and carried by `paginateMemoryArchive` and `get_memory`, but the
  dispatcher refuses the archive query; the fallback read returns the whole
  archive unpaged.
- Fix: see F1 and F3 in [findings-and-fixes.md](findings-and-fixes.md).
