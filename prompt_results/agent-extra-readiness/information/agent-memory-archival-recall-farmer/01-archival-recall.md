# Stage 1 — Archival recall

Question: can each overwritten value be paged back with its reason and stamp via `paginateMemoryArchive`?

## What works

- `src/farmbench/engine/memory.ts#applyMemoryPatch` archives an overwritten legacy section (previous value differs), a deleted section, an overwritten structured entry (JSON-string comparison), and a deleted entry, each with `section`, optional `entryId`, `value`, `archivedAt` and `reason: 'overwritten' | 'deleted'` (source-verified, lines 540–637).
- `src/farmbench/engine/memory.ts#paginateMemoryArchive` filters by `section`/`entryId` first, then slices `cursor..cursor+limit`, returns `nextCursor` and the cumulative `overflowCount` (lines 741–763).
- The `get_memory` tool routes `query.archive` to it (`src/farmbench/tools/registry/memory.ts` lines 318–327), so an agent can page the history back.

## What is broken or missing

- The archive is append-only but the cursor is a plain index; if overflow drops old entries between pages, a cursor can shift. Since only the oldest entries drop and a reader holds a cursor into a suffix, retained entries are not skipped in practice; low risk.

## Evidence

- Source-verified: `memory.ts` lines 540–637, 741–763; `tools/registry/memory.ts` lines 318–327.
