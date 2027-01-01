# 5. Closure

## Contract
`assertSeasonCloseable` requires an archive for every completed attempt and a classified, archived record for every failure; a harness error additionally requires a started/finished same-seed replacement (`lat.md/season-workflows.md#Cost and closure reporting`).

## Evidence
- Code: `src/farmbench/season/manager.ts#assertSeasonCloseable` throws on a completed attempt without `archivePath`, a failed attempt without `failureClass`+`archivePath`, a non-terminal declared/started attempt, and an unreliable harness replacement.
- Probe: `close.unreplaced: threw: Harness failure audit-season:alpha:s1:1 requires a started or fin...`.
- Probe: `close.replaced: 1`.

## What works
- Closed seasons cannot hide an unarchived completion, an unclassified failure or an unreplaced harness error.
- Replacement chain ends after one replacement (a failed replacement stays non-rankable).

## Gaps
- `assertSeasonCloseable` only checks `archivePath` presence, not that the archive file exists or verifies. A path string that points nowhere satisfies closure.
- It is called by `orchestrateSeason` and tests; the season CLI relies on `orchestrateSeason`, so the CLI path is covered.

## Fix
- Optionally pass an archive existence/checksum verifier into `assertSeasonCloseable` (or require `checkSeasonAttemptArchives` to pass before close) so closure rejects a dangling archive path.

