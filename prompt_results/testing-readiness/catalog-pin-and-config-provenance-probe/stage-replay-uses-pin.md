# Stage: replay uses the pin

## Claim under test

"Replay reads the pinned catalog, not whatever happens to be on disk later."

## Evidence matrix

| Axis | Evidence |
| --- | --- |
| Tool/schema | Replay command surface (`src/farmbench/cli/commands/replay.ts`). |
| Registration/availability | `runReplay`, `runReplayResume`, `runReplayFrames`, `runReplayDiff`. |
| Handler | `const catalog = await loadCatalogBundle();` then `createSession({ ..., catalogHash: run.meta.catalogHash, catalog, ... })` (`replay.ts:221-232`, `345-356`). |
| Engine mutation | Phases advanced with that catalog. |
| Scheduler/Night caller | N/A. |
| Persisted state/invariants | Snapshot state and grid are pinned; the catalog is not. |
| Observation/alert | Output echoes `catalogHash: run.meta.catalogHash` (`replay.ts:366`) - the recorded value, not the loaded one. |
| Ledger/NAV | Could reprice. |
| Source symbol | `src/farmbench/cli/commands/replay.ts#runReplayResume`; `src/farmbench/runner/dispatcher.ts#createSession`. |
| Evidence class | source-verified |

## Trace

State and grid truth are pinned by the snapshot (`replay.ts:214-232`), but the catalog is
read from disk. `createSession` does not validate `catalogHash` against `catalog.hash`, so
the printed hash can disagree with the catalog actually used.

## Verdict

**Not functional for the catalog pin.** Replay uses disk catalog, not the pin. See MED-2 in
[findings-and-fixes.md](findings-and-fixes.md).
