# Stage 4 - Evidence collection

Trace collecting season evidence; does it include V1-V9 status and dominance seeds?

## Evidence matrix

| Field | Result |
|---|---|
| Tool/schema | `collectSeasonEvidence(attempts, dominanceSeeds)` (`reports.ts:292`). |
| Registration/availability | Exported from the season module; **no production caller** - only tests (`tests/unit/season/orchestration-report.test.ts:155`). |
| Handler | Runs `checkSeasonAttemptArchives`, `collectExploitSuiteEvidence`, `collectDominanceEvidence`. |
| Engine mutation | None. |
| Scheduler/Night caller | None. |
| Persisted state/invariants | Returns `SeasonValidityEvidence` with `pass`. |
| Observation/alert | None unless a caller prints it. |
| Ledger/NAV | None. |
| Source symbol | `src/farmbench/season/reports.ts#collectSeasonEvidence`, `#checkSeasonAttemptArchives` |
| Evidence class | source-verified |

## Trace

The collector produces archive, exploit and dominance evidence and a four-seed dominance sweep
by default (`reports.ts:299-312`). But the season CLI never calls it and `buildSeasonReport`
never receives its result, so none of this reaches the written report. The release workflow
collects validity evidence through a *different* path (`validity:gates --collect`), which is
gated, but the season report itself carries no V-status.

## Result

Partially functional. Finding RPS-03 (Medium).
