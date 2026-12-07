# Stage 8 - Evidence and settlement

Does a fixed-seed 365-day year produce observable evidence that registers gate constants,
or are they advisory?

## Evidence matrix

| Field | Result |
|---|---|
| Tool/schema | Season run -> `buildSeasonReport` -> `writeSeasonReport` (`season/cli.ts:243-278`). |
| Registration/availability | `hashCatalogProvenance` is live in report build and write. |
| Handler | `writeSeasonReport` throws on provenance drift and on non-publishable validity *when supplied*. |
| Engine mutation | Season attempts mutate state normally. |
| Scheduler/Night caller | Season orchestration. |
| Persisted state/invariants | `catalogProvenance` persisted in `report.json`. |
| Observation/alert | Throw aborts the report write. |
| Ledger/NAV | Season NAV computed independently of provenance. |
| Source symbol | `src/farmbench/season/reports.ts#writeSeasonReport`, `src/farmbench/season/cli.ts` |
| Evidence class | source-verified |

## Trace

The only provenance gate that fires during a season is the equality check against the
current register hash. It proves the report was generated against the checked-in register,
not that the constants used were in that register. The validity argument is optional and
production never supplies it (see the sibling release-publication-seam audit), so the
V1-V9 branch at `reports.ts:322` is not exercised by the season CLI. Runtime not re-probed;
no 365-day season was executed.

## Result

Partially functional. Findings CPR-01, CPR-03, CPR-04.
