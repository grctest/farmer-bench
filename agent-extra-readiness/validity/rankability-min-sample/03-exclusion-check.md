# Stage 3 — Exclusion check

## Intent

`lat.md/scoring.md#Rankability and validity gates`: "everything else is auditable but excluded." `lat.md/season-workflows.md#Reports`: leaderboards rank rankable manifests; `SeasonReport.allAttemptsLeaderboard` is the audit view.

## Probe P-C (seed-1 context, synthetic manifests built from rankability helpers)

```
ranked runIds=[["R-ok"]] excludedPresent=false
audit  runIds=[["R-ok","F-fail"]] excludedPresent=true
buildLeaderboard(mixed) THREW: Cannot rank results that are excluded or carry a failure class
all-excluded THREW: Cannot build a ranked leaderboard: every attempt was excluded
```

`R-ok` is `completed`/no failure class; `F-fail` is `provider_failure` with `failureClass: 'provider_failure'` and `excludedFromRanking: true`.

## Live caller chain

`buildSeasonLeaderboard` (`src/farmbench/season/reports.ts:120`) filters `manifests` with `isRankable` before converting them (`manifestsToResultRecords`) and calling `buildLeaderboard` (`:126`). `exportLeaderboard` (`src/farmbench/runner/results.ts:1192`) applies the same filter to persisted cards. `medianNavByModel` (`src/farmbench/season/orchestration.ts:575`) skips non-rankable manifests. `buildLeaderboard` itself (`:956`) throws on any excluded record rather than silently including it.

## What works

Exclusion is a real state mutation on the output, not just a label: the failed run is absent from the ranked board and present in the audit board. A fully failed season has no leaderboard (`buildSeasonReport` sets `leaderboard: null` at `reports.ts:168`), and `src/farmbench/season/cli.ts:294-296` treats that as a failed publication (exit 1).

## What is broken / fragile

`buildLeaderboard` does not filter — it rejects the entire input (`F6`). The correctness of "only rankable outcomes enter a board" therefore depends on every caller remembering to filter first. A new caller that passes mixed records gets a crash rather than a filtered board; there is no `filterExcluded` option and no documented contract in the exported signature. This is fail-closed, so it is low severity, but it is a seam worth making explicit.

## Fix

Give `buildLeaderboard` an explicit `filterExcluded: true` option that performs the `isRankable` filter internally, and have `buildSeasonLeaderboard`/`exportLeaderboard` pass it. Keep the current throw as the default for unfiltered callers. Alternatively document the filter obligation on the exported symbol and add a `// @lat:` backlink so it is visible from `lat.md/scoring.md#Rankability and validity gates`.
