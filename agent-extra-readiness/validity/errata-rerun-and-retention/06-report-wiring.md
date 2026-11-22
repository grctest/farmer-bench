# Stage 6 — Report wiring

`buildSeasonLeaderboard` (`src/farmbench/season/reports.ts:109`) and `writeSeasonReport` (`:292`) are the report-side decision points: if drift, rerun or replacement rules matter, they must be consulted here.

## Live caller chain

- `buildSeasonLeaderboard` callers: `src/farmbench/season/reports.ts:169,171` (from `buildSeasonReport`), `src/farmbench/cli/commands/leaderboard.ts:36`, and `tests/unit/season/orchestration-report.test.ts:87`.
- `writeSeasonReport` callers: `src/farmbench/season/cli.ts:255` (the `season` command's report output) and `tests/unit/season/orchestration-report.test.ts:100`.
- Imports at the top of `reports.ts`: `isRankable`, `buildLeaderboard`, `collectArchiveEvidence`, exploit/dominance evidence — **no** errata, retention or bundles import.

The ranking predicate is `isRankable(manifest)` from `src/farmbench/runner/rankability.ts:30`, which only checks `excludedFromRanking`, `failureClass` and `outcome`. No drift, rerun or replacement rule participates.

## `--seed 1` probe result

`probe-report.ts` loaded the **actual** `--seed 1` season manifest and derived three cases:

| Case | Result |
|---|---|
| real attempt | `outcome:'interrupted'`, `failureClass:'round_budget'`, `excludedFromRanking:true` |
| rankable completed clone | `isRankable: true`; leaderboard entry `scripted-1 rank 1 runCount 1` |
| rankable + `rules-v2` drifted twin (different `contentHash`/`archiveDigest`) | leaderboard `runCount: 2` — **one entry, no drift split** |
| rankable + `provider_failure` bad replacement | `runCount: 2` in the audit view; report `failures: { completed:1, provider_failure:1 }` |

The real manifest's key list contains no `rulesHash`, `scoringHash`, `catalogHash`, `replacementOfRunId` or `replacedByRunId` (`carriesProvenanceHash:false`, `carriesReplacementLink:false`). `buildSeasonReport` returned `hasDriftField:false`, `hasRerunField:false`, `hasReplacementField:false`; its keys are `allAttemptsLeaderboard, failures, generatedAt, leaderboard, modelCosts, navAudits, noActionPolicy, schemaVersion, seasonId, totals`.

`writeSeasonReport` only calls `assertPublicArtifactDisclosesNoSeed` and writes bytes — it has no policy gate either.

Verdict: **Broken.** Reports can rank drifted attempts together and can only tally a bad replacement as a failure count; they cannot refuse it. Fix: add provenance and replacement fields to `AttemptManifest` (`season/orchestration.ts`), then in `buildSeasonLeaderboard` compute `detectAdapterDrift` against the committed provenance and split or refuse entries when `requiresNewEntry`/`requiresRerunForRuleChange` is true, and call `assertReplacementOnlyForHarnessError` before admitting a replacement. See F3, F5.
