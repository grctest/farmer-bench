# 6. Harness replacement

## Contract
`replaceHarnessFailedAttempt` creates a same-seed replacement only for an archived harness failure, keeps the seed unchanged, and ends the chain on a failed replacement (`lat.md/season-workflows.md#Cost and closure reporting`).

## Evidence
- Code: `src/farmbench/season/manager.ts#replaceHarnessFailedAttempt` requires `status === 'failed'`, `failureClass === 'harness_error'`, an `archivePath`, no existing `replacedByRunId`, and a unique replacement run id; the replacement copies `seed`, `modelKey`, `seedIndex`, `runNumber` and links `replacementOfRunId`.
- Code: `orchestrateSeason` skips ids containing `:replacement` when choosing replaceable failures.
- Probe: `replace.count: 3` (2 originals + 1 replacement); `replace.sameSeed: true`.

## What works
- Only archived harness failures are replaceable; the seed is unchanged; a replacement's own failure ends the chain.
- `orchestrateSeason` automatically runs the replacement once per original failure.

## Gaps
- None observed.

## Fix
- None.

