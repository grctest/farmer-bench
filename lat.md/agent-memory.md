# Agent memory

Agents keep durable notes across phases and days, with bounded sections, a scratchpad, and archival.

Memory is the agent's only persistence beyond observations, so limits and clearing rules matter for strategy. See [[tools#Observations]] for what is shown each round.

## Memory sections

Memory is split into fixed sections with per-entry and per-section limits.

[[src/farmbench/engine/memory.ts#MEMORY_SECTIONS]] names sections, and [[src/farmbench/engine/memory.ts#MEMORY_SECTION_ENTRY_LIMIT]] plus [[src/farmbench/engine/memory.ts#MEMORY_ENTRY_CHARACTER_LIMIT]] bound entries. [[src/farmbench/engine/memory.ts#MEMORY_SECTION_CHARACTER_LIMIT]] and [[src/farmbench/engine/memory.ts#MEMORY_SCRATCHPAD_CHARACTER_LIMIT]] bound total size.

## Updates and patches

Memory writes go through validated patch operations.

[[src/farmbench/engine/memory.ts#parseMemoryPatch]] validates a requested update, and [[src/farmbench/engine/memory.ts#applyMemoryPatch]] applies it. Rejected patches surface as tool errors rather than silent truncation.

## Scratchpad lifecycle

The scratchpad holds short-lived working notes and is cleared when a day closes without reflection.

[[src/farmbench/engine/memory.ts#clearScratchpad]] clears working notes, and the dispatcher calls it on unreflected day close. Reflection is tracked by [[src/farmbench/runner/reflection.ts#createReflectionTracker]], so memory survives exactly when the agent reflected.

## Archival

Old memory entries are archived under a bounded cap instead of being lost.

[[src/farmbench/engine/memory.ts#MEMORY_ARCHIVE_ENTRY_LIMIT]] bounds archives, and archive stamps record when entries moved. Retrieval tools expose archived notes without inflating the active prompt.
