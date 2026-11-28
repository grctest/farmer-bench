# Stage 01: Orientation — does the agent see rankable outcomes and the minimum?

Audit lens: only rankable outcomes enter leaderboards and small samples cannot be published as strong results. This stage traces one step of the agent's `--seed 1` operational loop against **current** source. No source, test, config, lat.md, or golden artifact was modified by this audit.

## What works

`RANKABLE_OUTCOMES = {'completed','bankrupt'}` and `MIN_RANKED_ATTEMPTS = 5` are exported from `src/farmbench/runner/rankability.ts:6-9`; `shouldExcludeFromRanking` (`:50-62`) adds failure-class and verification-telemetry exclusions, and `isRankable` (`:65-67`) negates it. `lat.md/scoring.md#Rankability and validity gates` documents all of this, including V10 ([S]). Probe: completed/bankrupt rank, provider_failure does not, a `harness_error` failure class on `completed` is excluded, `isSmallRankedSample(2)=true`, `(5)=false` ([R], `probe.json`).

## What is broken or missing for an AI agent

The rule set is visible in source/docs but not through the agent's tool surface: `buildObservation` and `input-schema-fallbacks.ts` expose no rankability/minimum field ([S]). The `public/ops-runner.ts:137-152` barrel exports the helpers, but a tool-calling agent has no read-only `get_rankability_policy` tool ([S]).

## How to fix it

Add a `get_ranking_policy` read-only tool returning rankable outcomes, exclusions, minimum and the current committed count; include a `rankability` block in `buildObservation`. ([S])

## Evidence

Helper probe results recorded in `probe.json` (`rankability` object); caller grep confirms public-barrel-only exposure ([S]).

## Design references

- `lat.md/scoring.md#Rankability and validity gates` (43-49) — `isRankable`, `MIN_RANKED_ATTEMPTS=5`, conditional V10.
- `lat.md/validity.md#Publication gates` (7-11) — V10 emitted only when ranking evidence supplied.
- `lat.md/season-workflows.md#Reports` (41-47) — ranked board filters excluded attempts.
- `lat.md/design-decisions.md#Evidence over claims` (55-57) — optional sections fail closed.
- `README.md`.
