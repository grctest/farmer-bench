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
