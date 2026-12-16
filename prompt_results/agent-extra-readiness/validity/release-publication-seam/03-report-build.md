# Stage 3 - Report build

## Does `buildSeasonLeaderboard` consume settled, rankable results?

**Rankable: yes. Settled: only indirectly (source-verified).**

- `buildSeasonLeaderboard` (reports.ts:242-269) drops manifests failing
  `isRankable` unless `includeExcluded`, throws when nothing remains, asserts
  adapter identity consistency (277-301), converts with
  `manifestsToResultRecords` and delegates to `buildLeaderboard` with basis
  `forced` by default.
- `buildLeaderboard` then runs `validateRunResultRecord` on each record,
  which checks score shape, NAV reconciliation, integer profit and that failed
  attempts are excluded (`lat.md/provenance-integrity.md#Manifest and result
  sealing`).
- There is no explicit `status === 'completed'` check: rankability comes from
  outcome/failureClass, so a manifest with no outcome at all would pass
  `isRankable` (rankability.ts rule 4 requires a defined outcome) and be
  validated by outcome elsewhere. In practice manifests are sealed with a
  score, so this is an edge case.

## Model grouping

`buildLeaderboard` groups by provider+modelKey, and `buildSeasonReport`
attaches costs keyed the same way (`buildModelCostReports`), so a season report
cannot merge two providers serving one model name.
