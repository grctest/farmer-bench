# Stage 5 - Report write

Lens: does writing the season report record the V1-V9 gate results and evidence,
or does it just emit structured prose?

## What the docs promise

- `lat.md/season-workflows.md#Reports`: "`writeSeasonReport` persists the
  result"; "`writeSeasonReport` calls `assertPublicArtifactDisclosesNoSeed`
  before an atomic write"; reports "carry validity evidence".
- `lat.md/validity.md#Publication and validity`: release decisions require
  independently verified evidence.

## What the code does

`writeSeasonReport(path, report, release?, options?)`
(`src/farmbench/season/reports.ts:624-671`):

1. if `options.attempts` is supplied, validates harness replacement chains
   (`assertReplacementEvidence`, `reports.ts:678-716`);
2. if `report.validity` is present, `assertPublishableValidity(report.validity)`
   (`reports.ts:633-636`);
3. if `release` is supplied, `assertPublishableValidity(release)`
   (`reports.ts:637-639`);
4. if both are present, compares only the sorted gate id lists
   (`reports.ts:640-654`);
5. checks catalog provenance against the current source register
   (`reports.ts:656-660`);
6. merges `validity` into the artifact and calls
   `assertPublicArtifactDisclosesNoSeed(artifact, reportPublicationSeeds(options))`
   (`reports.ts:661-668`);
7. `writeFileAtomic(path, JSON.stringify(artifact, null, 2))`
   (`reports.ts:669`).

`assertPublishableValidity` (`reports.ts:718-728`) only checks the boolean
`validity.publishable`; it never re-evaluates `results`, verifiers or evidence
completeness. A caller-supplied `{publishable: true, results: []}` object is
accepted.

The live season call is `writeSeasonReport(reportPath, report, undefined,
{attempts: result.attempts})` (`season/cli.ts:315-317`), and `report` is built
without a `validity` option (`season/cli.ts:283-290`). The written artifact
therefore has **no** `validity` key in production - only `leaderboard`,
`allAttemptsLeaderboard`, `boards`, `modelCosts`, `failures`,
`noActionPolicy`, `navAudits`, `catalogProvenance`, `leastLoss`, `totals`,
optional `errata` and `sessionSpanDays`.

Immediately after the write, `runSeasonCli` calls
`writeLeaderboard(dataDir, report.leaderboard, seasonId)`
(`season/cli.ts:318-320`), which validates shape and scans seeds
(`results.ts:1504-1540`) but consults no validity gate.

The written `report.json` has no reader: a repository search finds only the
writer (`season/cli.ts:313`) and no consumer, and the dashboard rebuilds its own
report from the manifest (`src/_elysia/app/src/routes/seasons.ts:215-233`).

## What works

- Seed hygiene on the written artifact is real when attempts are supplied:
  `reportPublicationSeeds` excludes public base seeds and
  `assertPublicArtifactDisclosesNoSeed` scans the serialized artifact
  (`reports.ts:603-617`, `results.ts:818+`).
- The write is atomic (`writeFileAtomic`, `reports.ts:669`).
- Replacement-chain evidence is validated when attempts are supplied.
- A *supplied* validity report that is non-publishable does block the write.

## What is broken or missing for an AI agent

- **C1**: on the only production path the write is ungated. The report and the
  leaderboard are persisted regardless of V1-V9, so the documented
  "cannot be published without V1-V9" is not enforced by the writer or its
  caller.
- **H4**: the writer's only gate trusts a caller-supplied `publishable`
  boolean; it does not re-derive it with `validityReleaseReport` or
  `validityEvidenceComplete`, so a hand-built report object passes.
- The written artifact records no gate rows, no dominance count and no
  evidence at all unless a caller volunteers them, and no caller does.
- `writeLeaderboard` writes a results-directory artifact without any gate.

## How to fix

- In `runSeasonCli`, after orchestration, build the real evidence (see Stage 4)
  and call `validityReleaseReport` before `writeSeasonReport`; pass the result
  as `release`.
- In `writeSeasonReport`, require a validity report (or an explicit
  `ungated: true` opt-out that stamps the report `ranked: false` and a
  `publicationBlocked` reason); replace `assertPublishableValidity`'s boolean
  trust with a call to `validityEvidenceComplete(report, verifiers)` and check
  that every gate id in `report.results` passes.
- Gate `writeLeaderboard` on the same decision (or write only to a clearly
  non-published `draft` path when ungated).

## Live-caller chain (probe substitute)

`runCli('season')` -> `runSeasonCli` -> `buildSeasonReport` (`cli.ts:283`,
no validity) -> `writeSeasonReport` (`cli.ts:315`, `release = undefined`) ->
`assertPublishableValidity` not reached -> `writeFileAtomic`
(`reports.ts:669`) -> `writeLeaderboard` (`cli.ts:319`) -> `results.ts:1504`.
Return code is `report.leaderboard === null ? 1 : 0` (`cli.ts:360`), i.e. 0
with a published board and no validity evidence.
