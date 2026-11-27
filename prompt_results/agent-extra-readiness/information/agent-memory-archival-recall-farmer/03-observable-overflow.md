# Stage 3 — Observable overflow

## Question

Does forcing the archive past its limit drop the oldest values while `archiveOverflowCount` surfaces the loss?

## Intended contract

`lat.md/agent-memory.md#Archival:27-33`: the newest 1,000 values are kept; drops are counted and reported rather than silent.

## Evidence

- **Source-verified:** `src/farmbench/engine/memory.ts#MEMORY_ARCHIVE_ENTRY_LIMIT:43` = 1000; `appendArchiveEntry:51-61` drops `appended.length - limit` oldest entries; `applyMemoryPatch:622-630` accumulates `archiveOverflowCount` (and `clearScratchpad:661-666` does likewise); `paginateMemoryArchive:754-756` includes the cumulative count on every page.
- **Runtime-probed:** 1,005 overwrites → `archive.length:1000`, `archiveOverflowCount:5`, first surviving value `v5` (v0–v4 dropped), active value `v1005`; count `5` appeared on both first and tail pages.

## Verdict

**Works.** Overflow is bounded and honestly surfaced. No finding at this stage.
