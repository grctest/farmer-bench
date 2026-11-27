# Stage 2 — Outcome classification

From fixed-seed runs, outcomes must be classified as rankable or not through the exposed helpers.

**What works [S/R].** `src/farmbench/runner/rankability.ts#shouldExcludeFromRanking:50-62` applies four ordered rules: explicit `excludedFromRanking`, any non-null `failureClass`, verification telemetry with `reviewedBad > 0` or `unreviewed > verified` (`:37-47`), and any outcome outside `RANKABLE_OUTCOMES` (`:60-61`). `isRankable:65-67` is the negation. Runtime probe on six records: `completed` → true, `bankrupt` → true, `agent_failure` → false, `excludedFromRanking:true` → false, `failureClass:'harness_error'` → false, `verification:{unreviewed:3,verified:1}` → false. This matches `lat.md/scoring.md#Rankability and validity gates:47-49`.

**Live callers [S].** `isRankable` is consumed by `src/farmbench/runner/results.ts#buildLeaderboard:978` and `#exportLeaderboard:1214`, `src/farmbench/season/reports.ts#buildSeasonLeaderboard:120`, `src/farmbench/season/orchestration.ts:575`, and `src/farmbench/season/reports.ts:168`. `shouldExcludeFromRanking` is also called by `src/farmbench/validity/gates.ts#evaluateOutcomes:338` and `src/farmbench/season/attempt.ts:605`, so classification is shared by cards, manifests and gates as the doc claims.

**What is broken [S].** `RANKABLE_OUTCOMES` itself is only read inside `shouldExcludeFromRanking:61`; there is no independent check that the allowlist is consulted on every outcome-producing surface. `src/farmbench/runner/results.ts#createRunResultRecord:394-424` does not call `isRankable` — exclusion is carried in as a caller argument (`excludedFromRanking?: boolean`, `:400`), so a caller can omit the flag on a non-rankable outcome and the card still validates unless the flag/failure-class consistency check at `:465-481` fires.

**Fix.** Derive `excludedFromRanking` inside `createRunResultRecord` from `isRankable` on the score outcome rather than trusting a caller flag.
