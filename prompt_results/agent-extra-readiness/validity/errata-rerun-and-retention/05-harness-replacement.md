# Stage 5 - Harness replacement

## What this stage asks

Replace a real archived `harness_error` attempt and check whether the original seed and evidence are retained, and whether the replacement path is reachable end to end.

## What the docs promise

`lat.md/season-workflows.md#Cost and closure reporting` (lines 65-73): "At close, `assertSeasonCloseable` validates the attempt set ... a `harness_error` additionally needs a started-or-finished same-seed replacement, which `replaceHarnessFailedAttempt` creates only for an *archived* harness failure and never changes the seed."

`lat.md/season-workflows.md#Attempt execution module` (lines 75-81): `recordHarnessFailure` "emits a `harness_error`, non-rankable manifest with zero usage - no retry, no reseed".

## What the code does

### The manager operation works in memory

`src/farmbench/season/manager.ts#replaceHarnessFailedAttempt` (lines 280-338):

- refuses a non-`harness_error` or non-failed attempt (288-295);
- refuses an unarchived harness failure (296-300);
- refuses a second replacement and a duplicate replacement id (301-314);
- sets `replacedByRunId` on the original and appends a new attempt with the same `seed`, `baseSeed`, `seedIndex`, `runNumber`, `modelKey` and `seasonId`, `status: 'declared'`, `replacementOfRunId: failedRunId` (317-337).

The original attempt is not removed or mutated except for the `replacedByRunId` link, so its archive and seed are retained. This satisfies the narrow "is the original seed and evidence retained" question at the API level.

### But nothing runs it end to end

1. **No CLI or tool reaches it.** `replaceHarnessFailedAttempt` is exported from `src/farmbench/public/ops-season.ts` (line 47) but has no CLI flag, no season subcommand and no agent tool. `src/farmbench/season/cli.ts` has no `replace` option (grep over the file: only `--resume`, `--allow-small-sample`, report/manifest flags). An operator must write a script against the ops API; the agent playing the season cannot do it at all.
2. **The close guard that requires a replacement is unreachable.** `src/farmbench/season/manager.ts#assertSeasonCloseable` (lines 374-431) is the function that throws when a `harness_error` has no started-or-finished same-seed replacement (404-421). Its only production caller is `src/farmbench/season/orchestration.ts#closeSeasonArchiveContent` (line 578), which itself is called only when `options.archiveContentReader !== undefined` (lines 530-533). No caller anywhere supplies `archiveContentReader`: grep over the repository finds only the option declaration (orchestration.ts line 176) and the two uses. `src/farmbench/season/cli.ts#runSeasonCli` builds `OrchestrationOptions` without it (lines 207-245).
3. **Therefore the CLI season closes with an unreplaced harness error.** `orchestrateSeason` records the failure (`recordHarnessFailure`, orchestration.ts lines 480-522) and returns; `runSeasonCli` then writes `report.json` and the leaderboard. `src/farmbench/season/reports.ts#seasonErrataAnnotations` labels the row `unreplaced-harness-error` (lines 436-441), but nothing refuses to write the report - `writeSeasonReport` iterates only records that already carry `replacementOfRunId` (reports.ts lines 701-704), so a harness error with no replacement is skipped.
4. **Resume loses the replacement.** `AttemptManifest` has no replacement fields, and `orchestrateSeason` never reads `replacementOfRunId`/`replacedByRunId` (grep over `orchestration.ts`: zero matches). On `--resume`, `planSeasonAttempts` re-plans the base matrix, so a replacement attempt created earlier is not part of `ordered`; the resumed `live` attempt list carries no replacement linkage. The sealed manifest cannot reconstruct the chain either (M-4).

### Seed retention in the replacement record

The replacement copies `seed` and `baseSeed` verbatim and `assertSeasonCloseable` compares `replacement.seed !== attempt.seed` (line 413). So at the one place the guard would run, seed retention is checked. At the report path, `assertReplacementEvidence` checks `failed.seed !== replacement.seed` (reports.ts lines 712-714). Both are correct - but the first is unreachable and the second only sees chains that are already present in the live attempt array.

## Findings

| Id | Severity | Finding |
| --- | --- | --- |
| H-3 | High | The close-time retention guard is unreachable: `assertSeasonCloseable` is called only from `closeSeasonArchiveContent`, gated on `archiveContentReader`, which no caller supplies. An unreplaced `harness_error` season closes, writes its report and leaderboard; the only replacement API is an ops-export with no CLI/tool, and the agent cannot use it. |
| M-4 | Medium | Replacement linkage is not persisted: `AttemptManifest` has no `replacementOfRunId`/`replacedByRunId`, and resume re-plans base attempts without rehydrating replacements, so the chain disappears after the season process exits or resumes. |
| L-5 | Low | `assertSeasonCloseable` accepts a replacement in `started` status with no archive path (it only rejects `declared`), so a started-but-unarchived replacement satisfies the guard. |

## What works

- `replaceHarnessFailedAttempt` correctly rejects non-harness failures and never changes the seed.
- `assertSeasonCloseable`, when called, checks model key, seed and back-link, and rejects a merely declared replacement.
- `recordHarnessFailure` produces a non-rankable manifest with zero usage and keeps the crash auditable.

## How to fix

- Call `assertSeasonCloseable` unconditionally at the end of `orchestrateSeason` (move it out of `closeSeasonArchiveContent`; the content seal can stay optional while the closure check always runs).
- Add a `farmbench season replace <failedRunId> <replacementRunId>` command routed through `runSeasonCli`, and persist the replacement in the manifest (`AttemptManifest.replacementOfRunId`/`replacedByRunId`), rehydrating it on resume from `readResumableManifests`.
- Require the replacement's archive before close, or record `archivePath` on the replacement when it completes and check it in `assertSeasonCloseable`.
