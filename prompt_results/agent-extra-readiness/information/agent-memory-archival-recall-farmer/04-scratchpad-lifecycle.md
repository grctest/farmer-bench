# Stage 4 — Scratchpad lifecycle

## Contract

Scratchpad clears only at the correct boundary, is snapshotted when stamped, and `update_memory` alone is not reflection.

## Implementation and live-caller chain

`clearScratchpad` (`memory.ts:641-668`) archives the scratchpad when `archivedAt` is supplied; `runner/phase-advance.ts:39-52` passes `state.clock` at clear time. `dispatcher.ts:1483-1490` skips reflection-activity credit for `update_memory`.

## Evidence

- **runtime-probed:** clearing a drafted scratchpad stamped day 300 left `archivedAt.day=300` regardless of when the note was authored.
- **source-verified:** reflection exclusion in dispatcher.

## Verdict

**Partial — [M3](findings-and-fixes.md):** the clear gate is correct; the stamp records overwrite/clear time rather than authoring time.

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact fixes.
