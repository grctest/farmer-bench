# Verification - agent memory archival recall

## What verified

- Every overwrite/delete path archives with reason and stamp; `paginateMemoryArchive` reads by section/entry id.
- Overflow drops the oldest and accumulates `archiveOverflowCount`, which the archive page returns.
- Scratchpad clearing is gated on a day change plus a non-reflective close and is archived with a stamp.
- `update_memory` is excluded from reflection activity.
- `persistTasksAndMemory` serializes the whole `MemoryState`, including the archive.
- Edge defects: key-order-sensitive churn, empty `refs` acceptance, `deleteSection` leaving entries.

## What did not verify

- Runtime: **not re-probed**. No dispatcher probe is authorized and the bash tool was not used.
- An actual session persist/restore round trip was not executed; persistence was verified by reading the writer and the `MemoryState` shape.
- Driving the archive past 1,000 entries was not executed; the drop arithmetic was read from source.

## rg queries

- `rg 'persistTasksAndMemory' src/farmbench/persistence` -> `snapshot-storage.ts:102,291`, `run-store.ts:1013`.
- `rg 'clearRunScratchpad|clearScratchpad|reflectionRequested|reflectionEligible' src/farmbench/runner` -> `phase-advance.ts:42-48,124-127,184,257-266,369`, `dispatcher.ts:284-285,442-443,791-792,1404-1405,1495`, `session-snapshot.ts:18-19,77-78,112-113`, `reflection.ts:130,176,182`.

## Evidence summary

5 stage docs; 3 findings (Low 3); all source-verified.

## Fixed setup

Runtime not re-probed. Fixed evidence setup per brief: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. (The prompt suggests `--seed 1`; no dispatcher probe is authorized.)

## Enhancement pass

Re-verified against current source (read-only; no runtime probe):

- ME-1: `applyMemoryPatch` still compares with raw `JSON.stringify` (`src/farmbench/engine/memory.ts:607-618`); `canonicalStringify` is available at `src/farmbench/core/canonical.ts:11` and sorts keys. Confirmed.
- ME-2: `isStringArray([])` is still `true` (`memory.ts:190-195`) and `isValidEntryField` still delegates `refs` to it (`:203-205`); `lat.md/agent-memory.md:13` still requires a non-empty array. Confirmed.
- ME-3: the `deleteSection` branch (`memory.ts:571-582`) still deletes only `sections[deleteSection]`; `entries` is untouched.
- Archive bound/overflow: `MEMORY_ARCHIVE_ENTRY_LIMIT = 1000` (`memory.ts:43`), drop in `appendArchiveEntry` (`:51-61`), cumulative count in `applyMemoryPatch` (`:629-638`) and `clearScratchpad` (`:668-674`), page read in `paginateMemoryArchive` (`:744-765`). Confirmed.
- Persistence: `persistTasksAndMemory` still serializes the whole `MemoryState` via `canonicalStringify` (`src/farmbench/persistence/snapshot-storage.ts:291-319`); `assertMemoryState` still enforces entry and archive bounds (`src/farmbench/engine/state/invariants.ts:288-358`).
- Scratchpad lifecycle: `clearRunScratchpad` still clears only when `dayChanged && closesWithoutReflection` (`src/farmbench/runner/phase-advance.ts:118-132`); `update_memory` remains excluded from `recordReflectionActivity` per `lat.md/agent-memory.md:25`.

What could not be re-verified: runtime archive overflow past 1,000 entries, an actual persist/restore round trip, and scratchpad clearing at a real day boundary. No dispatcher probe is authorized and bash was not used.

Queries/reads used: `read src/farmbench/engine/memory.ts`; `read src/farmbench/tools/registry/memory.ts`; `grep 'applyMemoryPatch|clearScratchpad|paginateMemoryArchive|MEMORY_ARCHIVE_ENTRY_LIMIT' src/farmbench`; `grep 'canonicalStringify' src/farmbench`; `read src/farmbench/runner/phase-advance.ts:30-139`; `read src/farmbench/persistence/snapshot-storage.ts:280-359`; `read src/farmbench/engine/state/invariants.ts:250-358`; `read lat.md/agent-memory.md`.

Evidence-class summary: source-verified 3 findings; committed-artifact 0; runtime-probed 0; historical 0. Runtime not re-probed.
