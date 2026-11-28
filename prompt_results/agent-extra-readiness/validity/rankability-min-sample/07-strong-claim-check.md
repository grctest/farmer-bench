# Stage 07: Strong-claim check — can a small sample be presented as a strong result?

Audit lens: only rankable outcomes enter leaderboards and small samples cannot be published as strong results. This stage traces one step of the agent's `--seed 1` operational loop against **current** source. No source, test, config, lat.md, or golden artifact was modified by this audit.

## What works

`warnSmallBoard` + exit 2 and the V10 gate both stop an explicit publication path ([S]); a record with `runCount:2` carries `smallSample:true` in the leaderboard schema so a consumer that reads the flag sees the caveat ([S]/[R]).

## What is broken or missing for an AI agent

No gate rewrites prose, marketing copy or report text to suppress or qualify a strong claim; the `smallSample` flag is a field, not a semantic constraint on downstream presentation ([S]). `writeSeasonReport` (`season/reports.ts:292-299`) writes a report with no validity field and no ranked-count check, so a season report can present a 1-run board as a result ([S]).

## How to fix it

Require `rankedAttemptCount >= MIN_RANKED_ATTEMPTS` (or an explicit `smallSample` acknowledgement) inside `writeSeasonReport` and persist the ranked count in `SeasonReport`; have `buildSeasonReport` refuse to emit a ranked board below the minimum ([S]).

## Evidence

Source-verified through CLI/gate/report paths ([S]); helper probe confirms the flag is advisory at library level ([R]).

## Design references

- `lat.md/scoring.md#Rankability and validity gates` (43-49) — `isRankable`, `MIN_RANKED_ATTEMPTS=5`, conditional V10.
- `lat.md/validity.md#Publication gates` (7-11) — V10 emitted only when ranking evidence supplied.
- `lat.md/season-workflows.md#Reports` (41-47) — ranked board filters excluded attempts.
- `lat.md/design-decisions.md#Evidence over claims` (55-57) — optional sections fail closed.
- `README.md`.
