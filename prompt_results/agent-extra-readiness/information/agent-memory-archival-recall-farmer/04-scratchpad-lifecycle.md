# Stage 4 — Scratchpad lifecycle

Question: does scratchpad clear only at the correct day boundary and get snapshotted when stamped, and does `update_memory` alone not count as reflection?

## What works

- `src/farmbench/engine/memory.ts#clearScratchpad` returns the state untouched when empty; with an `archivedAt` stamp it archives the old text under `notes`/`scratchpad` with reason `deleted` and accumulates overflow (source-verified, lines 644–673).
- The live caller `src/farmbench/runner/phase-advance.ts#clearRunScratchpad` passes the clock stamp and runs only from `advanceSessionPhase` after the day changed and the phase closed without reflection (documented in `lat.md/agent-memory.md#Scratchpad lifecycle`).
- `src/farmbench/runner/reflection.ts#recordReflectionActivity` excludes `update_memory` (dispatcher line ~1603 branches to `recordMemoryWriteActivity` instead), so writing a note does not mark the session reflected.

## What is broken or missing

- `applyMemoryPatch` line 633 sets `scratchpad: patch.scratchpad ?? memory.scratchpad` without archiving the previous scratchpad. The documented contract says it "archives every previous value it overwrites or deletes", and a scratchpad overwrite through `update_memory` is a real overwrite (F1). Only `clearScratchpad` archives.

## Evidence

- Source-verified: `memory.ts` lines 633, 644–673; `phase-advance.ts` lines 40–63; `dispatcher.ts` line ~1603.
