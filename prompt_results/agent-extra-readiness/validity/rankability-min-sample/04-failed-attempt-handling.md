# Stage 04: Failed-attempt handling — same-seed replacement

Audit lens: only rankable outcomes enter leaderboards and small samples cannot be published as strong results. This stage traces one step of the agent's `--seed 1` operational loop against **current** source. No source, test, config, lat.md, or golden artifact was modified by this audit.

## What works

`requiresSameSeedReplacement` (`rankability.ts:70-74`) returns true only for `harness_error`; `evaluateOutcomes` (`gates.ts:342-382`) requires `replacementSeedSame` or `replacementOfRunId` in that case, and `season/manager.ts#replaceHarnessFailedAttempt:236` creates the replacement only for an archived harness failure on the same seed ([S]).

## What is broken or missing for an AI agent

`replaceHarnessFailedAttempt` has no runtime caller in `src/` or `scripts/`: only the `public/ops-season.ts:47` barrel export and unit tests reference it ([S]: caller grep). `collectAutomatedValidityEvidence` does not populate V2 outcome evidence, so the gate requirement is not exercised by self-check/collect ([R]: `collect.json` has no `v2`).

## How to fix it

Invoke the replacement from `season/orchestration.ts` when a `harness_error` manifest is produced and stamp `replacementOfRunId`/`replacementSeedSame` into V2 outcome evidence consumed by `evaluateValidityGates` ([S]).

## Evidence

Caller grep shows barrel + tests only ([S]); `collect.json` evidence keys omit `v2` ([R]).

## Design references

- `lat.md/scoring.md#Rankability and validity gates` (43-49) — `isRankable`, `MIN_RANKED_ATTEMPTS=5`, conditional V10.
- `lat.md/validity.md#Publication gates` (7-11) — V10 emitted only when ranking evidence supplied.
- `lat.md/season-workflows.md#Reports` (41-47) — ranked board filters excluded attempts.
- `lat.md/design-decisions.md#Evidence over claims` (55-57) — optional sections fail closed.
- `README.md`.
