# Stage 4 - Evidence collection

Lens: when season evidence is collected, does it include V1-V9 status and
dominance seeds - and does anything consume it?

## What the docs promise

- `lat.md/season-workflows.md#Reports`: "`collectSeasonEvidence` gathers audit
  evidence"; the report is supposed to "carry validity evidence".
- `lat.md/validity.md#Publication gates`: "Ten gates (V1-V9, V13) cover
  fairness, completion, archives, scoring, feasibility, exploits, dominance,
  calibration, security and coverage; V10-V12 are conditional."
- `lat.md/validity-evidence.md#Automated evidence assembly`: `ValidityEvidence`
  is the typed object the gates evaluate, assembled by
  `buildValidityEvidence`/`collectAutomatedValidityEvidence`.

## What the code does

`collectSeasonEvidence` (`src/farmbench/season/reports.ts:504-527`):

```ts
export async function collectSeasonEvidence(attempts, dominanceSeeds = 4) {
  if (!Number.isSafeInteger(dominanceSeeds) || dominanceSeeds < 4)
    throw new RangeError('season validity evidence requires at least 4 dominance seeds (V7 minimum)');
  const archives = await checkSeasonAttemptArchives(attempts);
  const exploits = collectExploitSuiteEvidence();
  const dominance = collectDominanceEvidence(dominanceSeeds);
  return { archives, exploits, dominance, pass: seasonValidityEvidencePass({...}) };
}
```

It returns a bespoke `SeasonValidityEvidence` (`reports.ts:490-496`) with
exactly three sections:

| Section | Maps to | Missing |
|---|---|---|
| `archives` | V3 (partially) | V3 verifier, root-hash comparison |
| `exploits` | V6 | V6 verifier |
| `dominance` | V7 | V7 verifier |
| - | V1 fairness | absent |
| - | V2 outcomes | absent |
| - | V4 golden coverage | absent |
| - | V5 reference policy | absent |
| - | V8 calibration | absent |
| - | V9 security | absent |
| - | V10-V13 | absent |

It never constructs a `ValidityEvidence`, never calls `validityReleaseReport`,
and its `pass` boolean is a hand-copied policy
(`seasonValidityEvidencePass`, `reports.ts:569-589`) that repeats the V6/V7
thresholds rather than reading them from `gates.ts`. A change to
`evaluateExploits` or `evaluateDominance` would not update it.

The only live caller is `runSeasonEvidenceCli` (`season/cli.ts:434-481`):

- reads the manifest with `verifyArchives: false` (`season/cli.ts:448-450`);
- loads result cards and builds archive inputs
  (`seasonArchiveEvidenceInputs`, `reports.ts:542-562`);
- prints `{kind:'season_evidence', evidence}` and returns `evidence.pass ? 0 : 1`
  (`season/cli.ts:460-472`).

Nothing persists that output. `writeSeasonReport` does not accept it, and the
season run does not invoke the evidence subcommand. It is a diagnostic dead end.

`seasonArchiveEvidenceInputs` also silently skips attempts whose manifest has
no `archivePath` (`reports.ts:551`), and `SeasonArchiveCheck.pass` only requires
at least one row plus zero failures (`reports.ts:479-487`). A season where one
attempt is archived and four are not can report `pass: true`.

## What works

- The archive check re-verifies real archive manifests without re-executing runs
  (`collectArchiveEvidence`, `validity/evidence.ts:517-558`).
- Exploit and dominance collection are deterministic and fail closed at the
  `pass` level (no model calls, no archive mutation).
- Below-minimum dominance is refused by the collector (`reports.ts:513-517`) and
  by the CLI flag parser (see Stage 7).

## What is broken or missing for an AI agent

- **H3**: evidence collection covers only archive/V6/V7, is not a
  `ValidityEvidence`, and is disconnected from both the report write and the
  publication gate. The "audit evidence" an agent can gather changes no
  decision.
- **M8**: unarchived attempts are skipped, so partial archive coverage can pass.
- Duplicated gate policy in `seasonValidityEvidencePass` can drift from
  `evaluateExploits`/`evaluateDominance`.

## How to fix

- Replace `SeasonValidityEvidence` with the full `ValidityEvidence`:
  have `collectSeasonEvidence` accept the season manifest, resolve attempts
  through `fairnessAttemptsFromManifest` (`publish-gate.ts:267`), build archive
  directories from `seasonArchiveEvidenceInputs`, parse calibration evidence,
  then call `createProductionVerifiers({...})` and
  `validityReleaseReport(evidence, production.verifiers)`.
- Attach that report to `SeasonReport.validity` and pass it to
  `writeSeasonReport` as `release`.
- Make `seasonArchiveEvidenceInputs` fail closed on a missing `archivePath`
  instead of `continue`, or return an explicit `unarchivedRunIds` list that
  `SeasonArchiveCheck` requires to be empty.

## Live-caller chain (probe substitute)

`runCli('season')` -> `runSeasonCli` -> `runSeasonEvidenceCli`
(`season/cli.ts:141-147`) -> `readSeasonManifest(..., {verifyArchives:false})`
(`cli.ts:448`) -> `seasonArchiveEvidenceInputs` (`reports.ts:457`) ->
`collectSeasonEvidence` (`reports.ts:456`) -> `collectExploitSuiteEvidence` and
`collectDominanceEvidence` (`reports.ts:519-520`) -> JSON print
(`cli.ts:460-471`) -> process exit. No consumer.
