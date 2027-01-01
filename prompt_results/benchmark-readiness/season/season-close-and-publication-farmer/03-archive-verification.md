# 3. Archive verification

## Contract
`checkSeasonAttemptArchives` re-verifies each archive checksum and the saved-score match without re-executing runs (`lat.md/season-workflows.md#Reports`).

## Evidence
- Code: `src/farmbench/season/reports.ts#checkSeasonAttemptArchives` calls `collectArchiveEvidence`; a row fails when `!checksumValid || !requiredRecordsPresent || !reportMatchesSavedScore`, and `pass` requires a non-empty passing set.
- Live caller: `collectSeasonEvidence` → `checkSeasonAttemptArchives`; `runSeasonCli` calls `collectSeasonEvidence` (`src/farmbench/season/cli.ts:315`).
- Code: `seasonArchiveEvidenceInputs` derives `reportMatchesSavedScore` by comparing canonical hashes of the saved result score and the manifest score.

## What works
- Checksum verification and saved-score match are fail-closed (absent evidence fails).

## Gaps
- `checkSeasonAttemptArchives` has no direct caller outside `collectSeasonEvidence` (used internally; exported for tests).
- `seasonArchiveEvidenceInputs` silently omits manifests without an `archivePath`; closure (`assertSeasonCloseable`) separately rejects completed attempts without archives, so the omission is covered.

## Fix
- None required.

