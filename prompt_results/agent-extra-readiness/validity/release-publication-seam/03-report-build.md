# Stage 3 - Report build

Lens: when the season report is assembled, does it consume settled, rankable
results - or can unsettled / unsealed / incomparable attempts reach the board?

## What the docs promise

- `lat.md/season-workflows.md#Reports`: "`buildSeasonLeaderboard` filters
  through the shared `isRankable` predicate by default and throws when nothing
  is rankable - a fully failed season gets no leaderboard rather than fabricated
  ranks. `includeExcluded: true` yields the all-attempts audit board ... `checkSeasonAttemptArchives`
  re-verifies each archive checksum without re-executing runs and fails closed
  when required records or the saved-score match are absent."
- `lat.md/scoring.md#Rankability and validity gates`: "Only clean completed and
  bankrupt outcomes rank"; `buildLeaderboard` "requires one provenance identity
  per board (`rulesHash`, `catalogHash`, `scoringHash`, `engineBuildHash`,
  `seasonCommitment`) and refuses a record that lacks the requested
  holding/forced basis".

## What the code does

`buildSeasonLeaderboard` (`src/farmbench/season/reports.ts:242-269`):

- filters `manifests` through `isRankable` unless `includeExcluded`
  (`reports.ts:252-255`);
- throws when the ranked list is empty (`reports.ts:256-260`);
- calls `assertNoAdapterDrift(ranked)` (`reports.ts:261-263`), which compares
  only `provider`, `modelKey`, `promptTemplateHash`, `modelSettings`, `stance`
  and `inspectionProbability` per model (`reports.ts:277-311`);
- converts through `manifestsToResultRecords` (`reports.ts:207-232`), which
  calls `createRunResultRecord(identity, score, conduct, stewardship, usage,
  excluded, failureClass)` **without a provenance argument**;
- calls `buildLeaderboard(records, { allowExcluded, basis: 'forced',
  publication })` (`reports.ts:264-268`).

`buildLeaderboard` (`src/farmbench/runner/results.ts:1160-1223`) does validate
each card (`validateRunResultRecord`), refuses duplicate run ids and mixed
seasons, and (with `publication: true`) refuses a model group below
`MIN_RANKED_ATTEMPTS` (5). But its provenance-identity check
(`results.ts:1187-1199`, identity from `resultProvenanceIdentityKey` at
`results.ts:1150-1158`) reads the provenance field that
`manifestsToResultRecords` just dropped. Every card therefore has the same
all-null identity, and the check cannot detect a board that mixes rules,
catalogs, scoring policies or engine builds.

`AttemptManifest` does carry the data needed to catch that -
`runConfigIdentity` with `horizonDays`, `difficulty`, `observability`,
`perturbation`, `rulesHash`, `catalogHash`, `scoringHash`
(`season/orchestration.ts:46-65`) - but `buildSeasonLeaderboard` never compares
it, and `readSeasonManifest` does not reject a mixed bundle either
(`season/manifests.ts:245-319`).

## What works

- Failed attempts are excluded by the shared `isRankable` predicate, and a
  fully failed season throws rather than inventing ranks.
- Cards are schema-validated, NAV-reconciled and duplicate-run-checked.
- The audit view (`includeExcluded: true`) is explicit and separate.
- Adapter drift on prompt template/settings/stance/inspection is caught.

## What is broken or missing for an AI agent

- **M2**: the provenance-identity guard is vacuous on every season board because
  `manifestsToResultRecords` omits provenance. An attempt from a different
  ruleset/catalog/scoring identity can share a median with this season's runs as
  long as the adapter fields match. `runConfigIdentity` is never compared.
- Attempts are not required to be **settled or sealed** to rank: no check for
  `contentManifest.archivePath`, `contentHash` or `sealStatus`. Archive
  verification only happens in `checkSeasonEvidence`, which the report path
  never calls. A completed attempt without a verified archive can appear on the
  board.
- `publication: true` enforces only the five-attempt sample floor; it does not
  consult V1-V9.

## How to fix

- In `manifestsToResultRecords` (`reports.ts:207`), thread a provenance object
  built from the manifest's `runConfigIdentity` and model settings into
  `createRunResultRecord` so `buildLeaderboard`'s identity guard becomes real.
- In `buildSeasonLeaderboard`, additionally assert one `runConfigIdentity` per
  board (reuse `RUN_CONFIG_IDENTITY_FIELDS`, `orchestration.ts:57-65`) and
  require `archivePath` + a non-empty `contentHash` before a manifest ranks.
- Consider calling `checkSeasonAttemptArchives`/`seasonArchiveEvidenceInputs`
  from the report build so archive verification is a precondition of the board,
  not a separate command.

## Live-caller chain (probe substitute)

`runCli('season')` -> `runSeasonCli` -> `buildSeasonReport`
(`season/cli.ts:283`) -> `buildSeasonLeaderboard` (`reports.ts:347-352`) ->
`manifestsToResultRecords` (`reports.ts:264`) -> `buildLeaderboard`
(`results.ts:1160`). `runCli('leaderboard')` -> `runLeaderboard`
(`cli/commands/leaderboard.ts:65`) -> `buildSeasonLeaderboard` from the sealed
manifest. `src/_elysia/app/src/routes/seasons.ts:143` reaches it too through
`safeLeaderboard`. None of these callers compares `runConfigIdentity`.
