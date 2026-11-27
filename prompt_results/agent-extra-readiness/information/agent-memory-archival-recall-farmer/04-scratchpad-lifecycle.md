# Stage 4 — Scratchpad lifecycle

## Question

Does the scratchpad clear only at the correct day boundary, get snapshotted when stamped, and does `update_memory` alone not count as reflection?

## Intended contract

`lat.md/agent-memory.md#Scratchpad lifecycle:21-26`: clears when a day closes without reflection; snapshots old text into `notes.scratchpad`; writing a note is not reflection.

## Evidence

- **Source-verified:** `src/farmbench/engine/memory.ts#clearScratchpad:641-668` returns state untouched for an empty scratchpad (`:645-647`), archives old text with `reason:'deleted'` only when a stamp is supplied (`:650-660`). Live caller `src/farmbench/runner/phase-advance.ts#clearRunScratchpad:39-52` is invoked in `#advanceSessionPhase:115-117` only when `dayChanged && closesWithoutReflection` (`end_day` trigger, or night close with no `reflectionRequested`/`reflectionEligible`) and in `#persistReflectionResolution:169`.
- **Source-verified:** `src/farmbench/runner/reflection.ts#recordReflectionActivity` (referenced by `lat.md/agent-memory.md:23-25`) excludes `update_memory` from the activity that sets `reflectionEligible`; dispatcher gates the `reflect` tool to the reflection window (`dispatcher.ts:494-505`).
- **Runtime-probed:** `update_memory({scratchpad:'temporary note'})` → `OK`, scratchpad set; archive entries stamped with the clock day at the time each patch/clear occurred (`archivedAt.day` advanced 1→64 across the 1,005-patch probe), i.e. clear-time stamps rather than the note's original write day.

## Verdict

**Lifecycle gates work**, but archived scratchpad stamps reflect clear/overwrite time, not note-creation time (F3). No silent success observed.
