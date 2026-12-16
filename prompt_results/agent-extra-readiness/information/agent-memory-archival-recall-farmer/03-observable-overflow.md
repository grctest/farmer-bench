# Stage 3 — Observable overflow

Question: does forcing the archive past its limit drop the oldest values while `archiveOverflowCount` surfaces the loss?

## What works

- `src/farmbench/engine/memory.ts#appendArchiveEntry` appends then slices to `MEMORY_ARCHIVE_ENTRY_LIMIT` (1,000), returning the dropped count (source-verified, lines 53–64).
- `applyMemoryPatch` and `clearScratchpad` add each drop to the persisted `archiveOverflowCount` (cumulative, never reset), and `paginateMemoryArchive` returns it as `overflowCount` (lines 627–636, 666–672, 756–762).
- `src/farmbench/engine/state/invariants.ts` bounds `archive.length` to the limit and validates the entries and the non-negative overflow count (~lines 330–368).

## What is broken or missing

- The overflow count is only exposed when an archive page is read; the observation/notebook does not surface it unless the agent pages the archive (minor discoverability).

## Evidence

- Source-verified: `memory.ts`; `invariants.ts` lines 328–368.
