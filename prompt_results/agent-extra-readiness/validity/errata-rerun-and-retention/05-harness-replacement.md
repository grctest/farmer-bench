# Stage 5 - Harness replacement

## Replace a real archived `harness_error` attempt: is the original seed and evidence retained?

**Yes (source-verified).**

`replaceHarnessFailedAttempt` (manager.ts:280-338):

- requires `status === 'failed'`, `failureClass === 'harness_error'` and an
  `archivePath` before creating anything (288-300);
- refuses a second replacement (301-303, 304-314);
- keeps the original attempt row unchanged except for `replacedByRunId`
  (315), and appends a replacement row copying `seed`, `baseSeed`, `seedIndex`,
  `runNumber`, `seasonId` and `modelKey` with `status: 'declared'` and
  `replacementOfRunId` (317-333).

The original's seed and archived evidence are therefore retained, and the
replacement starts on the same seed.

## Reachability

- Exported through `src/farmbench/public/ops-season.ts:47`.
- No non-test internal caller (grep). `assertSeasonCloseable` requires the
  replacement to exist but does not create it.

## Non-harness attempts

It throws for any other failure class (289-295), and `requiresSameSeedReplacement`
(rankability.ts:93-97) says only `harness_error` needs replacement, matching
`lat.md/scoring.md#Failure attribution` (context_overflow is excluded without
consuming a replacement slot).
