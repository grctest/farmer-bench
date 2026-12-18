# Stage 4 - Retention probe

## What this stage asks

Try to replace a `provider_failure` attempt and check whether `assertReplacementOnlyForHarnessError` rejects it, and whether the replacement-only policy is enforced on the report path.

## What the docs promise

`lat.md/validity-evidence.md#Errata and retention` (line 55): `assertReplacementOnlyForHarnessError` "allows replacement only for a failed attempt with `failureClass === 'harness_error'`, on the same seed, linked back by `replacementOfRunId`, and only when the original evidence is still retained". `indexRetainedEvidence` "rejects duplicate run ids and fingerprints canonically sorted records"; `discoverRetainedEvidence` "resolves by run id instead of trusting a model-supplied path".

## What the code does

### The rejection itself works

`src/farmbench/validity/retention.ts#assertReplacementOnlyForHarnessError` (lines 74-97) rejects, in order: a failed record whose `failureClass` is not `harness_error` (so a `provider_failure` is rejected), a source that is not `failed`, a false `sameSeed`, a replacement whose `replacementOfRunId` does not equal the failed run id, and a failed attempt with no retained `archivePath`/`transcriptPath`.

At the manager layer `src/farmbench/season/manager.ts#replaceHarnessFailedAttempt` (lines 280-338) independently refuses any attempt that is not `failed` with `failureClass === 'harness_error'` (lines 288-295), refuses one without an archive (296-300), refuses a second replacement (301-303), and refuses a replacement id that already exists (304-314). It creates the replacement with the same `seed`, `baseSeed`, `seedIndex`, `runNumber` and `modelKey` (317-337). This is the strongest part of the whole policy and is covered by `tests/unit/season/manager.test.ts` (lines 126-139).

### Where it is reachable

`assertReplacementOnlyForHarnessError`'s only production chain:

`src/farmbench/season/reports.ts#assertReplacementEvidence` -> `assertReplacementChain` -> `assertReplacementOnlyForHarnessError`.

`assertReplacementEvidence` is called by `src/farmbench/season/reports.ts#writeSeasonReport` only when `options.attempts !== undefined` (lines 630-632). The only live caller that supplies attempts is `src/farmbench/season/cli.ts#runSeasonCli` (lines 315-317). `writeSeasonReport` is also exported on `src/farmbench/public/ops-season.ts` (line 77), so an API caller may omit attempts and skip the check entirely.

### sameSeed does not compare seeds

`RetainedEvidenceRecord` (`retention.ts`, lines 5-14) has no seed field. `assertReplacementOnlyForHarnessError` takes `sameSeed: boolean` from its caller. The only internal caller, `assertReplacementChain` (lines 99-110), passes `sameSeed: failed.seasonId === replacement.seasonId` (line 109). Season identity is not seed identity: every attempt in a season shares the season id, so this argument is always true on the real path. The live report caller compensates afterwards: `assertReplacementEvidence` compares `failed.seed !== replacement.seed` and throws (reports.ts lines 705-715), and its own comment says "the retention helper only compares season identity". But the helper's published contract still says "same seed", and any other caller of `assertReplacementChain` would get no seed check.

### Paths are trusted strings

`indexRetainedEvidence`'s `validatePaths` option only checks that at least one path is *defined* (lines 35-41); the default call in `assertReplacementEvidence` passes no options. `discoverRetainedEvidence` (55-67) likewise only checks presence. Nothing checks that the archive/transcript exists, is inside the run directory, or belongs to the run id. The doc's "instead of trusting a model-supplied path" is true only of the *lookup key* (run id), not of the stored path.

## Findings

| Id | Severity | Finding |
| --- | --- | --- |
| M-8 | Medium | Replacement-only retention is enforced on the report path only when the optional `options.attempts` is supplied to `writeSeasonReport`; the public API allows omitting it, and no other publication path checks retention. |
| L-1 | Low | `assertReplacementChain` passes season equality (`failed.seasonId === replacement.seasonId`) as `sameSeed`; `RetainedEvidenceRecord` carries no seed, so the helper cannot verify seed identity. The live caller `assertReplacementEvidence` adds a real seed check. |
| L-4 | Low | Retained evidence paths are checked for presence only. `indexRetainedEvidence({validatePaths})` never checks existence or containment, and `discoverRetainedEvidence` returns the record's path unchecked. |

## What works

- A `provider_failure` cannot be replaced through the manager API, and the retention helper would reject it if it ever saw one.
- The original attempt is kept (status `failed`, archive intact) and the replacement links back with `replacementOfRunId`; the seed is copied, never changed.
- `indexRetainedEvidence` rejects duplicate run ids and fingerprints records in sorted order.

## How to fix

- Make the retention check unconditional in `writeSeasonReport`: derive the records from the persisted season manifest when `options.attempts` is absent (extend `AttemptManifest` with the replacement fields first - see M-4).
- Add `seed` to `RetainedEvidenceRecord` and compare `failed.seed === replacement.seed` inside `assertReplacementOnlyForHarnessError` (or `assertReplacementChain`) instead of taking a boolean.
- Validate paths in `indexRetainedEvidence`: resolve each path, require it to exist and stay under the run/data directory, reusing `src/farmbench/persistence/run-directory.ts#runResultFilePath`-style containment.
