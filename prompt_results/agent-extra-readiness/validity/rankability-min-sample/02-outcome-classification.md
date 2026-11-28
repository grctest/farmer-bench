# Stage 02: Outcome classification — are `--seed 1` outcomes classified by the exposed helper?

Audit lens: only rankable outcomes enter leaderboards and small samples cannot be published as strong results. This stage traces one step of the agent's `--seed 1` operational loop against **current** source. No source, test, config, lat.md, or golden artifact was modified by this audit.

## What works

The classification is centralized: `season/attempt.ts:604` stamps `excludedFromRanking: shouldExcludeFromRanking(...)` into every manifest, `season/orchestration.ts:575` skips non-rankable manifests when building the ranked set, and `season/reports.ts:120` filters with `isRankable` ([S]). `createRunResultRecord` (`results.ts:404`) now derives exclusion from `isRankable({score})` so a caller cannot un-exclude a failed card ([S]).

## What is broken or missing for an AI agent

Classification happens in the season layer, not inside `buildLeaderboard` for arbitrary callers: a direct `buildLeaderboard(records, {allowExcluded:true})` bypasses the filter by design and produces an audit board with the same schema ([S]). No fixed-seed dispatcher probe produced a ranked season in this audit (season manifest artifacts were not generated); classification is source-verified plus helper-probed, not a full `--seed 1` season probe ([S]/[R]).

## How to fix it

Keep the audit board but add a distinct `kind` marker and require an explicit audit flag in `writeLeaderboard`; add a fixed-seed integration probe that drives a season and inspects manifest exclusion stamps ([S]).

## Evidence

`probe.json`: `rankableCompleted=true`, `rankableBankrupt=true`, `rankableProviderFailure=false`, `excludeFailureClass=true` ([R]). `createRunResultRecord:404` source read ([S]).

## Design references

- `lat.md/scoring.md#Rankability and validity gates` (43-49) — `isRankable`, `MIN_RANKED_ATTEMPTS=5`, conditional V10.
- `lat.md/validity.md#Publication gates` (7-11) — V10 emitted only when ranking evidence supplied.
- `lat.md/season-workflows.md#Reports` (41-47) — ranked board filters excluded attempts.
- `lat.md/design-decisions.md#Evidence over claims` (55-57) — optional sections fail closed.
- `README.md`.
