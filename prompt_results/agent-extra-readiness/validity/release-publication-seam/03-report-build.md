# Stage 03: Report build — does it consume settled, rankable results?

Audit lens: a season report cannot be published without V1-V9 and with thin dominance evidence. This stage traces one step of the agent's `--seed 1` operational loop against **current** source. No source, test, config, lat.md, or golden artifact was modified by this audit.

## What works

`season/reports.ts#buildSeasonLeaderboard:109-130` filters via `isRankable` and throws when nothing is rankable; `buildSeasonReport:133-208` builds ranked and all-attempts boards, NAV audits and failure tallies ([S]). `checkSeasonAttemptArchives:223-252` exists and re-verifies archive checksums without re-executing runs ([S]).

## What is broken or missing for an AI agent

`buildSeasonReport` does **not** call `checkSeasonAttemptArchives`, so report build does not itself verify settlement ([S]). `collectArchiveEvidence` defaults `reportMatchesSavedScore` to false when absent (`evidence.ts:196`), so an archive row without that evidence fails closed only if it reaches a gate ([S]).

## How to fix it

Call `checkSeasonAttemptArchives` inside `buildSeasonReport` and fail closed when any saved-score match is absent; persist its verdict in `SeasonReport` ([S]).

## Evidence

Caller grep: `checkSeasonAttemptArchives` referenced only by `collectSeasonEvidence` and tests ([S]).

## Design references

- `lat.md/season-workflows.md#Reports` (41-47) — report writer and evidence collector.
- `lat.md/scripts-and-tooling.md#Calibration and release` (31-37) — RELEASE_COMMANDS and dist/release.json.
- `lat.md/validity.md#Publication gates` (7-11) — V1-V9/V10 fail-closed report.
- `lat.md/validity-evidence.md#Automated evidence assembly` (51-55) — opt-in external sections.
- `README.md`.
