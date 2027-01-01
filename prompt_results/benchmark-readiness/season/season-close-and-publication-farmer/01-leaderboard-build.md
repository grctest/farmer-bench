# 1. Leaderboard build

## Contract
`buildSeasonLeaderboard` includes only rankable attempts by default, supports the audit board via `includeExcluded`, defaults to the forced basis, and throws when nothing is rankable (`lat.md/season-workflows.md#Reports`, `lat.md/scoring.md#Rankability and validity gates`).

## Evidence
- Code: `src/farmbench/season/reports.ts#buildSeasonLeaderboard` filters `manifests.filter(isRankable)` unless `includeExcluded === true`, throws `Cannot build a ranked leaderboard: every attempt was excluded` when empty, and passes `basis: options.basis ?? 'forced'` to `buildLeaderboard`.
- Code: `assertNoAdapterDrift` compares provider+modelKey identities on the ranked board and refuses merged boards on drift.
- Probe: `leaderboard.entries: [{"model":"alpha","rank":1},{"model":"beta","rank":1}]`.

## What works
- Rankable-only default, audit view, forced basis, empty-board throw and adapter-drift refusal are all live.

## Gaps
- Adapter drift is only checked on the ranked board (`assertNoAdapterDrift`), not the audit view; documented behaviour.
- The public helper `manifestsToResultRecords` is used internally and exported; no external caller beyond the barrel.

## Fix
- None required.

