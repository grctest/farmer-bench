# Stage: no hot swap

## Claim under test

"Replacing the catalog file mid-season cannot silently reprice the live run."

## Evidence matrix

| Axis | Evidence |
| --- | --- |
| Tool/schema | Catalog is loaded from disk by `loadCatalogBundle()` (`src/farmbench/catalog/loader.ts`). |
| Registration/availability | Replay commands call it unconditionally (`src/farmbench/cli/commands/replay.ts:221`, `345`). |
| Handler | `createSession` uses `sessionRun.catalog` (the freshly loaded one) for systems (`dispatcher.ts:403-414`). |
| Engine mutation | Advanced phases price from the loaded catalog. |
| Scheduler/Night caller | Same session. |
| Persisted state/invariants | State does not embed catalog objects (`assertNoCatalogReferences`), so nothing in state detects a changed catalog. |
| Observation/alert | `runReplayResume` reports hash equality but not catalog identity; no rejection on catalog change. |
| Ledger/NAV | Pricing can change silently between the recorded run and the replay. |
| Source symbol | `src/farmbench/cli/commands/replay.ts#runReplayResume:221-232`; `src/farmbench/runner/dispatcher.ts#createSession:378-424`. |
| Evidence class | source-verified |

## Trace

1. A run stores `meta.catalogHash`.
2. Replay loads whatever catalog is on disk now.
3. The hash is passed into `createSession` but never compared to `catalog.hash`.
4. Therefore a swapped catalog is used for pricing while the output still prints the old
   `catalogHash` (`replay.ts:366`).

## Verdict

**Not functional** on the replay/session path. The guard that exists in `restoreRun` is
simply not on this path. See MED-2 in [findings-and-fixes.md](findings-and-fixes.md).
