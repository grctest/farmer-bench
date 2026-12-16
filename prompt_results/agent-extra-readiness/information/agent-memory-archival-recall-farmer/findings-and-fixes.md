# Findings and fixes

Severity-ranked, all source-verified (no runtime probe was run).

## F1 — MEDIUM: a scratchpad overwrite through `update_memory` is not archived

- Where: `src/farmbench/engine/memory.ts#applyMemoryPatch` line 633: `scratchpad: patch.scratchpad ?? memory.scratchpad` with no archive entry, while `lat.md/agent-memory.md#Updates and patches` states the patch "archives every previous value it overwrites or deletes".
- Chain: `update_memory` (`src/farmbench/tools/registry/memory.ts` lines 501–507) → `parseMemoryPatch` → `applyMemoryPatch` with the clock stamp.
- Why it matters: an agent that overwrites a long scratchpad note loses it silently; only the day-boundary `clearScratchpad` archives. That is the one memory-loss path the audit is meant to catch.
- Fix: when `patch.scratchpad` is defined and differs from `memory.scratchpad`, append a `{section:'notes', entryId:'scratchpad', value: previous, archivedAt, reason:'overwritten'}` entry before assigning, and accumulate overflow exactly as `clearScratchpad` does.

## F2 — LOW: overflow count is only visible when the archive is paged
- Where: `memory.ts#paginateMemoryArchive` returns `overflowCount`, but the notebook/observation views do not surface it.
- Fix: include `archiveOverflowCount` in the memory status/notebook readout so loss is visible without paging.

## F3 — LOW: archive can occupy megabytes of every snapshot
- Where: `MEMORY_ARCHIVE_ENTRY_LIMIT` 1,000 × legacy section values up to `MEMORY_SECTION_CHARACTER_LIMIT` 4,000 (or 2,000-char entries), persisted in `state_json` and `memory_snapshot` on every commit.
- Fix: add a byte/character budget for the archive (not just an entry count) and page old values out to the run store if needed.

## F4 — LOW: cursor semantics under overflow are implicit
- Where: `paginateMemoryArchive` slices the filtered list by a numeric cursor while `appendArchiveEntry` can drop the oldest entries between calls.
- Fix: document that cursors are only valid for the retained suffix, or key pages by archive entry identity.

## Verdict

The archival-recall contract holds for sections and structured entries, and overflow is honest; the scratchpad patch path is the one silent-loss exception.
