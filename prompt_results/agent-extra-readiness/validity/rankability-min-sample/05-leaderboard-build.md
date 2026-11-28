# Stage 05: Leaderboard build — does it consume only rankable outcomes?

Audit lens: only rankable outcomes enter leaderboards and small samples cannot be published as strong results. This stage traces one step of the agent's `--seed 1` operational loop against **current** source. No source, test, config, lat.md, or golden artifact was modified by this audit.

## What works

`season/reports.ts#buildSeasonLeaderboard:109-130` filters first, then `results.ts#buildLeaderboard:966-1099` validates every record, enforces one season id, rejects duplicate run ids and deduplicates medians by provider+model; small samples are annotated `smallSample:true, minimumRankedSamples:5` (`:1062-1064`) ([S]). Probe with two records returned one entry with `runCount:2` and the annotation ([R], `probe.json`).

## What is broken or missing for an AI agent

The annotation is still advisory at the library level: `buildLeaderboard` itself happily returns a schema-valid small board ([R]). The blocking behavior now lives one layer up in the CLI and publish gate, so any new caller of the library can republish a small board by ignoring the flag ([S]).

## How to fix it

Make `buildLeaderboard` accept an explicit `publication: true` option that throws below `MIN_RANKED_ATTEMPTS`, and have publication callers pass it ([S]).

## Evidence

Probe: `buildLeaderboard([2 records])` → `smallSample:true`, no exception ([R], `probe.json`).

## Design references

- `lat.md/scoring.md#Rankability and validity gates` (43-49) — `isRankable`, `MIN_RANKED_ATTEMPTS=5`, conditional V10.
- `lat.md/validity.md#Publication gates` (7-11) — V10 emitted only when ranking evidence supplied.
- `lat.md/season-workflows.md#Reports` (41-47) — ranked board filters excluded attempts.
- `lat.md/design-decisions.md#Evidence over claims` (55-57) — optional sections fail closed.
- `README.md`.
