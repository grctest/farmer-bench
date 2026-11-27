# Stage 3 — Exclusion check

Non-rankable outcomes must actually be removed from the leaderboard, not merely labelled.

**What works [S/R].** `src/farmbench/runner/results.ts#buildLeaderboard:976-983` validates every record and throws `Cannot rank results that are excluded or carry a failure class` if `isRankable` is false and `allowExcluded !== true`. `src/farmbench/season/reports.ts#buildSeasonLeaderboard:117-129` filters manifests with `isRankable` before converting them, and throws when nothing is rankable (`:121-125`). Runtime probe: passing a single record with `excludedFromRanking:true` threw exactly that error; a 2-record clean board produced one entry (not two labelled rows). `lat.md/season-workflows#Reports:43-47` documents this filter.

**What is broken [S].** The audit view is a first-class output: `buildSeasonReport:171-173` always builds `allAttemptsLeaderboard` with `includeExcluded:true`, which reaches `buildLeaderboard` as `allowExcluded:true` (`reports.ts:127`) and bypasses the guard entirely. That board carries the same `Leaderboard` schema and the same `smallSample` field, so an operator consuming the report cannot distinguish "ranked board" from "all-attempts audit board" by shape — only by field name. `writeLeaderboard` (`results.ts:1240-1275`) will happily persist either.

**Fix.** Give the excluded board a distinct schema marker (e.g. `kind: 'audit'`) and make `writeLeaderboard` refuse to write a board with `allowExcluded:true` unless an explicit `--audit` flag is present.
