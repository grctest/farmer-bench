# Stage 3 — Observable overflow

## Contract

Forcing the archive past its limit must drop oldest values and surface the loss.

## Implementation and live-caller chain

`appendArchiveEntry` (`memory.ts:50-61`) slices off the oldest once the bound is hit and returns `dropped`; `applyMemoryPatch` accumulates it into `archiveOverflowCount` (`:622-630`). `paginateMemoryArchive` surfaces the count (`:754-756`).

## Evidence

- **runtime-probed:** 1005 patches → `archive.length=1000`, `archiveOverflowCount=4`, page `overflowCount=4`.

## Verdict

**Works.** No finding.

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact fixes.
