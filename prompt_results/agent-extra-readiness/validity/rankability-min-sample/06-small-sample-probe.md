# Stage 06: Small-sample probe — fewer than five ranked runs

Audit lens: only rankable outcomes enter leaderboards and small samples cannot be published as strong results. This stage traces one step of the agent's `--seed 1` operational loop against **current** source. No source, test, config, lat.md, or golden artifact was modified by this audit.

## What works

`cli/commands/leaderboard.ts#warnSmallBoard:18-44` computes the minimum `runCount` across entries and reports an error naming V10; `runLeaderboard` returns **2** and skips `writeLeaderboard` when it fires (`:66`, `:74`) ([S]). `validity/publish-gate.ts#evidenceFromInput:77-85` always supplies `v10`, defaulting a missing board to `rankedAttemptCount:0`, so `validity publish` blocks a small board ([S]). `evaluateRankedSample` (`gates.ts:265-275`) fails when count < 5 ([S]).

## What is broken or missing for an AI agent

`evaluateValidityGates({})` emitted only V1-V9 ([R]: `probe.json`, `emptyGates`); `collectAutomatedValidityEvidence` has no `rankedAttemptCount` input path, so `scripts/validity-gates.ts --collect` and `--self-check` still emit no V10 ([R]: `collect.json`, `selfcheck.json` lack `v10`). The hard gate therefore exists only on the `validity publish --board` and CLI leaderboard paths ([S]).

## How to fix it

Populate `v10` in `collectAutomatedValidityEvidence` from a `--board`/season manifest count (default 0 so absence fails closed), or emit `V10: missing()` from `evaluateValidityGates` when `evidence.v10` is absent ([S]).

## Evidence

Probe: `evaluateValidityGates({})` → ids V1..V9 only; `buildLeaderboard` 2-run board annotated; `collect.json` has no `v10` ([R]).

## Design references

- `lat.md/scoring.md#Rankability and validity gates` (43-49) — `isRankable`, `MIN_RANKED_ATTEMPTS=5`, conditional V10.
- `lat.md/validity.md#Publication gates` (7-11) — V10 emitted only when ranking evidence supplied.
- `lat.md/season-workflows.md#Reports` (41-47) — ranked board filters excluded attempts.
- `lat.md/design-decisions.md#Evidence over claims` (55-57) — optional sections fail closed.
- `README.md`.
