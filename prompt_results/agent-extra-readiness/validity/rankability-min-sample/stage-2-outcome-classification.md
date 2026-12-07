# Stage 2 — Outcome classification

From fixed-seed runs, are outcomes classified as rankable or not via the exposed helpers?

## Trace

- `isRankable` is `!shouldExcludeFromRanking` (`src/farmbench/runner/rankability.ts:88-90`).
- `shouldExcludeFromRanking` excludes on an explicit flag, any non-null `failureClass`, delegated-review telemetry (`reviewedBad > 0` or `unreviewed > verified`), or an outcome outside `RANKABLE_OUTCOMES` (`rankability.ts:71-85`).
- Live consumers: `season/reports.ts:137`, `season/orchestration.ts:605`, `season/human-baseline.ts:656`, `season/attempt.ts:574`, `validity/gates.ts:753`, `runner/results.ts:416,1102,1346`.

## Defect

When a record has no `outcome`, no `score.outcome`, no failure class and no flag, the final check is skipped (`outcome !== undefined && ...`) and the record ranks. `isRankable({})` is true. Validated result records always carry an outcome, but the predicate alone is fail-open (RANK-03).

## Gate

Executed across all ranking surfaces. Evidence class: source-verified.
