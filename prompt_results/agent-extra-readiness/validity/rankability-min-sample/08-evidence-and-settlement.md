# Stage 08: Evidence and settlement — observable enforcement

Audit lens: only rankable outcomes enter leaderboards and small samples cannot be published as strong results. This stage traces one step of the agent's `--seed 1` operational loop against **current** source. No source, test, config, lat.md, or golden artifact was modified by this audit.

## What works

The observable effects are: CLI leaderboard exit 2 + skipped write ([S]), `validity publish` `allowed:false` with `reason:'gates failed: V10'` when a small board is supplied ([S]), and a `smallSample` field on the board entry ([R]). These are real, decision-changing effects on two paths ([S]/[R]).

## What is broken or missing for an AI agent

The automated gate artifact (`--collect`, `--self-check`) carries no V10, and `dist/release.json` records only step exit codes, so the release artifact cannot prove the small-sample rule was evaluated ([R]/[A]). The season evidence collector `collectSeasonEvidence` (now default 4 dominance seeds) is still test/barrel-only with no production caller ([S]).

## How to fix it

Persist V10 result and ranked count into the collect/release artifacts; wire `collectSeasonEvidence` into `season/cli.ts` before `writeSeasonReport` and include its result in the report ([S]).

## Evidence

`collect.json` lacks `v10` ([R]); caller grep for `collectSeasonEvidence` shows only `public/ops-season.ts` and tests ([S]).

## Design references

- `lat.md/scoring.md#Rankability and validity gates` (43-49) — `isRankable`, `MIN_RANKED_ATTEMPTS=5`, conditional V10.
- `lat.md/validity.md#Publication gates` (7-11) — V10 emitted only when ranking evidence supplied.
- `lat.md/season-workflows.md#Reports` (41-47) — ranked board filters excluded attempts.
- `lat.md/design-decisions.md#Evidence over claims` (55-57) — optional sections fail closed.
- `README.md`.
