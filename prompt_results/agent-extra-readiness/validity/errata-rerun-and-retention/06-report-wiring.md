# Stage 6 - Report wiring

## What this stage asks

Do `buildSeasonLeaderboard` / `writeSeasonReport` consult drift, rerun or replacement rules before a season report or leaderboard is published?

## What the docs promise

`lat.md/season-workflows.md#Reports` (lines 51-57): leaderboards and reports "rank only rankable manifests and carry validity evidence"; `buildSeasonLeaderboard` filters through `isRankable` and throws when nothing is rankable; `writeSeasonReport` persists the result.

`lat.md/scoring.md#Rankability and validity gates` (lines 55-67): `buildLeaderboard` "additionally requires one provenance identity per board (`rulesHash`, `catalogHash`, `scoringHash`, `engineBuildHash`, `seasonCommitment`)".

## What the code does

### buildSeasonLeaderboard

`src/farmbench/season/reports.ts#buildSeasonLeaderboard` (lines 242-269):

1. filters manifests through `isRankable` unless `includeExcluded` (252-255);
2. throws when nothing is rankable (256-260);
3. calls `assertNoAdapterDrift(ranked)` (261-263);
4. calls `buildLeaderboard(manifestsToResultRecords(ranked), ...)` (264-268).

What is checked:
- rankability (outcome completed/bankrupt, no failure class, no excluded flag, no unverified delegated work);
- `assertNoAdapterDrift` (lines 296-311) groups by provider+model and refuses if the canonical hash of `{provider, modelKey, promptTemplateHash, modelSettings, stance, inspectionProbability}` differs - so prompt/settings/stance/inspection drift *is* caught;
- `buildLeaderboard` refuses mixed season ids, duplicate run ids and (nominally) mixed provenance identity.

What is **not** checked:
- `manifestsToResultRecords` (lines 207-232) never passes provenance to `createRunResultRecord`, so every record's provenance is `undefined`; `resultProvenanceIdentityKey` (`src/farmbench/runner/results.ts`, lines 1148-1158) then returns the same all-null JSON for every record and the "one provenance identity" guard is vacuous (M-11). `rulesHash`, `catalogHash`, `scoringHash`, `engineBuildHash` and `seasonCommitment` are not compared.
- No errata, rerun or retention rule is consulted. Grep over `reports.ts` for `requiresRerun|errataAffecting|ERRATA_REGISTER` returns only the local annotation type/function.

### buildSeasonReport

`src/farmbench/season/reports.ts#buildSeasonReport` (lines 315-413):

- refuses zero manifests and mixed seasons (319-325);
- builds the ranked board (null when nothing rankable) and the all-attempts audit board (347-355);
- attaches `leastLoss` (379-382) and passes through `options.validity` and `options.errata` (383-384).

The `errata` field is a pure annotation list produced by `seasonErrataAnnotations` (419-444). It changes no board, total or verdict. `src/farmbench/season/cli.ts#runSeasonCli` supplies it (lines 280-289), but the dashboard report route (`src/_elysia/app/src/routes/seasons.ts`, lines 205-234) rebuilds the report without it, so the annotations are not even displayed.

### writeSeasonReport

`src/farmbench/season/reports.ts#writeSeasonReport` (lines 624-671):

- validates replacement evidence only when `options.attempts` is supplied (630-632) - see M-8;
- refuses a non-publishable stored/release validity if one is supplied (633-639);
- refuses mismatched gate coverage between stored and release validity (640-654);
- re-checks catalog provenance against the live source register (656-660);
- runs `assertPublicArtifactDisclosesNoSeed` (665-668) and writes atomically (669).

No drift, rerun or errata-register check. `runSeasonCli` passes `release = undefined` (line 315), so a season report is written even when no validity report exists at all.

### V4 is not a rule-correctness gate

`src/farmbench/validity/gates.ts#GATE_NAMES` names V4 "Rule and scoring correctness" (line 312), but `evaluateValidityGates` evaluates V4 with `evaluateGolden(evidence.v4)` (lines 534-537), and `GoldenCoverageEvidence` (lines 164-172) is six booleans about fixture coverage (opening/terminal NAV, assets, liabilities, Day-365 crops, bankruptcy). It never reads a rules or scoring hash, an errata record or a rerun.

### V10 board count is not tied to the evidence

`src/farmbench/validity/publish-gate.ts#readRankedAttemptCount` (lines 194-209) takes the smallest `runCount` from any JSON array/entries file passed as `--board`. It checks no season id, provenance or archive against the evidence being published, so any five-run board satisfies the independent V10 count (M-10).

## Findings

| Id | Severity | Finding |
| --- | --- | --- |
| M-7 | Medium | V4 is named "Rule and scoring correctness" but evaluates only golden fixture coverage; it never checks rules/scoring hashes or errata, so no gate owns rule-change correctness. |
| M-10 | Medium | `--board` ranked-attempt count is not tied to the season or evidence it verifies; any board with at least five runs satisfies V10. |
| M-11 | Medium | Season leaderboard records are built without provenance, making `buildLeaderboard`'s one-provenance-identity guard vacuous on this path. |
| M-8 | Medium | `writeSeasonReport` enforces replacement-only retention only when the optional `attempts` option is supplied; the public API allows skipping it. |

## What works

- Rankability filtering and the small-sample publication refusal are real.
- The season report refuses mixed seasons and re-checks catalog provenance and seed disclosure before writing.
- `writeSeasonReport` refuses a supplied non-publishable validity report.

## How to fix

- Pass provenance into `manifestsToResultRecords` from `AttemptManifest.runConfigIdentity` (rules/catalog/scoring) plus provider/model/settings, so `buildLeaderboard`'s identity guard is non-vacuous.
- Rename V4 to what it checks (golden coverage) or implement the named check: bind `SCORING_POLICY_HASH`, the committed rules hash and `ERRATA_REGISTER` into `evaluateGolden`.
- Bind `--board` to the season: require `board.seasonId === evidence season` and re-verify each entry's provenance against the attempts manifest.
- Make `attempts` mandatory for `writeSeasonReport` (or derive it from the manifest) and have `runSeasonCli` pass the validity report instead of `undefined`.
