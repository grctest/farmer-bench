# Stage 1 - Archival recall

Can each overwritten value be paged back with its reason and stamp via `paginateMemoryArchive`?

**Verdict: Fully functional.**

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | yes | `get_memory` with `{ archive: true }` (`src/farmbench/tools/registry/memory.ts:320-327`) |
| Reachable | yes | `memory` domain tool, `phase: '*'` |
| Executed | yes | `paginateMemoryArchive(memory, cursor, limit, section, entryId)` (`memory.ts:321-327`) |
| Effective | yes | filters then slices, returns `items`/`nextCursor` (`src/farmbench/engine/memory.ts:744-765`) |
| Observable | yes | items carry `section`, `entryId`, `value`, `archivedAt`, `reason` (`memory.ts:112-118`) |
| Settled/durable | yes | archive is part of `MemoryState` (`memory.ts:100`) |
| Repeatable | yes | append-only order, default page 10 |

## Trace

- Writes: `applyMemoryPatch` archives overwritten/deleted legacy values (`memory.ts:559-582`) and structured entries (`memory.ts:594-618`).
- Scratchpad snapshot: `clearScratchpad` archives under `notes`/`scratchpad` with reason `deleted` (`memory.ts:648-675`).
- Read: `paginateMemoryArchive` (`memory.ts:744-765`).
- Docs: `lat.md/agent-memory.md:29`.
- Evidence class: source-verified.

## What works

Every overwrite/delete path funnels through `appendArchiveEntry` and is readable by section and entry id with its stamp and reason.
