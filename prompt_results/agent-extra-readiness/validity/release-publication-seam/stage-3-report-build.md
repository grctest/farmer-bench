# Stage 3 - Report build

Trace building the season leaderboard; does it consume settled, rankable results?

## Evidence matrix

| Field | Result |
|---|---|
| Tool/schema | `buildSeasonLeaderboard(manifests, options)` (`reports.ts:126`). |
| Registration/availability | Called by `buildSeasonReport` (`reports.ts:187`, `:189`), the leaderboard CLI (`cli/commands/leaderboard.ts:65`) and the seasons route. |
| Handler | Filters by `isRankable` unless `includeExcluded`. |
| Engine mutation | None. |
| Scheduler/Night caller | Season orchestration. |
| Persisted state/invariants | Throws `RangeError` when nothing is rankable (`reports.ts:138-142`). |
| Observation/alert | Caller must surface the throw; season CLI does (`season/cli.ts:251-270`). |
| Ledger/NAV | NAV comes from the settled attempt records. |
| Source symbol | `src/farmbench/season/reports.ts#buildSeasonLeaderboard` |
| Evidence class | source-verified |

## Trace

The ranked board consumes only rankable manifests; the audit board is built separately with
`includeExcluded: true` (`reports.ts:186-191`). A fully failed season throws instead of
fabricating ranks. Fully functional.

## Result

Functional.
