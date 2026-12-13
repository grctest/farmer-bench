# Stage 3 — Observable overflow

Does forcing the archive past its limit drop the oldest values while
`archiveOverflowCount` surfaces the loss?

## Yes mechanically

- `MEMORY_ARCHIVE_ENTRY_LIMIT = 1000` (`engine/memory.ts:38-43`).
- `appendArchiveEntry` appends, computes `dropped = max(0, length - limit)` and keeps the
  newest `limit` (`memory.ts:50-61`).
- `applyMemoryPatch` accumulates drops into `archiveOverflowCount`
  (`memory.ts:629-638`); `clearScratchpad` does the same (`memory.ts:668-674`). The count is
  cumulative across patches, not reset.
- The invariant bounds archive length and validates the overflow count
  (`engine/state/invariants.ts:339-372`).
- `paginateMemoryArchive` includes `overflowCount` in every page
  (`memory.ts:758-764`), and `get_memory` exposes it.

## Observability gap

The daily prompt memory payload contains only `sections`, `scratchpad` and structured
`entries` (`providers/prompt.ts:564-575`): **archive length and overflow count are not in the
prompt**. The loss is therefore observable only if the agent knows to call
`get_memory({archive: true})` - it is not "surfaced" to a model that never asks. From the
agent's perspective, silent loss remains possible, which is exactly the lens's concern. The
`update_memory` tool description mentions the archive cap (`tools/registry/memory.ts:420`),
so a careful agent can know, but nothing reports when a drop actually happened.

## Defect

See M3 in findings-and-fixes.md: include `archiveOverflowCount` (and archive length) in the
memory digest or the memory reminders so an overflow is visible without an explicit query.

## Bound check

The archive is bounded and canonical hashing includes it, so persistence and invariants stay
tractable at 1,000 entries.

**Runtime not re-probed.**
