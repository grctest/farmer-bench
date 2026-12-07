# Stage 3 - Observable overflow

Does forcing the archive past its limit drop the oldest values while `archiveOverflowCount` surfaces the loss?

**Verdict: Fully functional.**

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | yes | `get_memory` archive page and full memory read |
| Reachable | yes | memory tool |
| Executed | yes | `appendArchiveEntry` on every archive write (`src/farmbench/engine/memory.ts:51-61`) |
| Effective | yes | appends then slices off the oldest by `dropped` (`memory.ts:55-60`) |
| Observable | yes | cumulative `archiveOverflowCount` (`memory.ts:629-638`, `:668-674`) returned as `overflowCount` (`memory.ts:761-764`) |
| Settled/durable | yes | stored on `MemoryState` (`memory.ts:102`) |
| Repeatable | yes | deterministic |

## Trace

- Cap: `MEMORY_ARCHIVE_ENTRY_LIMIT = 1000` (`memory.ts:43`).
- Drop and count: `dropped = max(0, appended.length - LIMIT)` (`memory.ts:56`).
- Accumulation: `overflow = (memory.archiveOverflowCount ?? 0) + dropped` (`memory.ts:629`); scratchpad path adds its own dropped (`:668`).
- Read: `paginateMemoryArchive` includes `overflowCount` when defined (`memory.ts:761-764`).
- Docs: `lat.md/agent-memory.md:31`.
- Evidence class: source-verified.

## What works

Overflow is bounded, oldest-first, cumulative across patches, and published rather than silent.
