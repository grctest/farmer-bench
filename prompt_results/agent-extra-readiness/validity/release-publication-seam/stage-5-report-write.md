# Stage 5 - Report write

Does writing the report record the gates and evidence, or just emit prose?

## Evidence matrix

| Field | Result |
|---|---|
| Tool/schema | `writeSeasonReport(path, report, release?)` (`reports.ts:316`). |
| Registration/availability | Called by the season CLI (`season/cli.ts:275`) and tests. |
| Handler | Throws when supplied validity is non-publishable or provenance drifts; else writes JSON. |
| Engine mutation | None. |
| Scheduler/Night caller | Season CLI. |
| Persisted state/invariants | `report.json` with optional `validity`; `catalogProvenance` compared before write (`reports.ts:331`). |
| Observation/alert | Throw aborts the write. |
| Ledger/NAV | Report carries NAV audits. |
| Source symbol | `src/farmbench/season/reports.ts#writeSeasonReport`; `src/farmbench/season/cli.ts` |
| Evidence class | source-verified |

## Trace

The production season path builds the report without `validity` (`season/cli.ts:245-250`)
and calls `writeSeasonReport(reportPath, report)` with no release (`:275`). In
`writeSeasonReport`, `validity = release ?? report.validity` is then `undefined`, so the
non-publishable branch (`reports.ts:322-330`) is skipped entirely. The report is written with
only the provenance equality check. The gate exists but is not on the path.

## Result

Not functional for publication gating. Finding RPS-01 (High).
