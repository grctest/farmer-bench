# Stage 1 — Archival recall

## Contract

Each overwritten value must be paged back with its reason and stamp.

## Implementation and live-caller chain

`applyMemoryPatch` (`engine/memory.ts:536-632`) archives previous values with `reason:'overwritten'|'deleted'` and `archivedAt` (`:544-621`). `paginateMemoryArchive` (`:737-758`) filters by section/entryId, slices by cursor and returns `overflowCount`. Public read path: `tools/registry/memory.ts` → `update_memory` / archive paging tools.

## Evidence

- **runtime-probed:** seed 1, 1005 overwrites of `notes.n0` → archive length 1000, overflow 4, `paginateMemoryArchive(...,'notes','n0')` returned 3 items + `overflowCount:4`.

## Verdict

**Works.** Recall is complete and observable. No finding.

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact fixes.
