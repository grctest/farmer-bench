# Stage 3 — Observable overflow

**Question:** does forcing the archive past its limit drop the oldest values while `archiveOverflowCount` surfaces the loss?

**Contract:** `lat.md/agent-memory.md#Archival` — "`MEMORY_ARCHIVE_ENTRY_LIMIT` keeps the newest 1,000 overwritten or deleted values … drops the oldest records once the cap is crossed. The drop count is reported as `archiveOverflowCount`, so retention loss is visible rather than silent … `paginateMemoryArchive` … includes that cumulative overflow count in the response. Overflow accumulation survives successive patches rather than resetting on each one."

## What works (source-verified)

- `src/farmbench/engine/memory.ts#MEMORY_ARCHIVE_ENTRY_LIMIT` = 1,000 (line 46). `#appendArchiveEntry` (lines 53–64) appends then slices to the cap and returns `dropped = max(0, length - limit)`.
- `src/farmbench/engine/memory.ts#applyMemoryPatch` accumulates every drop into `overflow = (memory.archiveOverflowCount ?? 0) + dropped` and emits `archiveOverflowCount` only when non-zero (lines 627–636). `#clearScratchpad` does the same (lines 653–672). The count is cumulative and never reset.
- `src/farmbench/engine/memory.ts#paginateMemoryArchive` returns `overflowCount` from `memory.archiveOverflowCount` (lines 756–762); `MemoryArchivePage` types it (lines 691–696).
- `src/farmbench/tools/registry/memory.ts#get_memory` no-arg path returns the full `MemoryState` (lines 317–318, 398–410), which includes `archiveOverflowCount`; the operator memory desk `src/_elysia/app/src/sessions/memory-desk.ts#memoryDeskView` explicitly surfaces `archiveOverflowCount: page.overflowCount ?? 0` (line 119). So loss is observable without needing a filtered archive query. **This resolves the prior report's F2** (see findings-and-fixes.md).
- `src/farmbench/engine/state/invariants.ts#assertMemoryState` bounds `archive.length` to `MEMORY_ARCHIVE_ENTRY_LIMIT` (lines 414–421) and requires `archiveOverflowCount` to be a non-negative safe integer (lines 442–448), so a forged/overflowing count fails closed on restore.

## What is broken or missing

- **LOW — no byte/character budget for the archive** (prior F3): 1,000 entries × up to `MEMORY_SECTION_CHARACTER_LIMIT` 4,000 chars (or `MEMORY_ENTRY_CHARACTER_LIMIT` 2,000-char entries) can occupy megabytes, and `src/farmbench/persistence/snapshot-storage.ts#persistTasksAndMemory` serializes the whole memory object on every commit (lines 321–329) into both `memory_snapshot` and the snapshot `state_json`. Bounded by count, not size; observability is intact but storage grows.
- **LOW — cursor semantics under overflow are implicit** (prior F4): `paginateMemoryArchive` slices a filtered array by numeric cursor while `appendArchiveEntry` can drop the oldest records between pages; a held cursor is only valid for the retained suffix. Only the oldest drop, so retained entries are not skipped in practice, but the contract does not say so.

Note: paged archive recall via `get_memory({archive:true})` is blocked by the schema gap documented in [01-archival-recall.md](01-archival-recall.md); overflow itself is nevertheless visible via the no-arg full dump and the operator desk.

## How to fix

- Add a total archive character/byte budget alongside `MEMORY_ARCHIVE_ENTRY_LIMIT` in `src/farmbench/engine/memory.ts#appendArchiveEntry` (drop oldest until both count and byte caps hold), and surface the budget in the `get_memory` description.
- Document the suffix-only cursor validity in `lat.md/agent-memory.md#Archival`, or key archive pages by entry identity.

## Evidence

- source-verified: `memory.ts` lines 46, 53–64, 627–636, 653–672, 691–696, 742–763; `tools/registry/memory.ts` lines 317–318, 398–410; `memory-desk.ts` line 119; `invariants.ts` lines 371–449; `snapshot-storage.ts` lines 301–329.
- committed-doc: `lat.md/agent-memory.md#Archival`, `lat.md/engine-support.md#Memory and physics`.
