# Stage 4 - Retention probe

## Probe

Try to replace a `provider_failure` attempt: does
`assertReplacementOnlyForHarnessError` reject it?

## Trace (source-verified)

`assertReplacementOnlyForHarnessError` (retention.ts:74-97) checks in order:

1. `failed.failureClass !== 'harness_error'` → throw "only a harness_error
   attempt can be replaced" - so `provider_failure` is rejected.
2. `failed.failed !== true` → throw.
3. `!sameSeed` → throw.
4. `replacement.replacementOfRunId !== failed.runId` → throw.
5. no retained archive or transcript on the failed attempt → throw.

## The `sameSeed` weakness

`RetainedEvidenceRecord` (retention.ts:5-14) has `runId`, `seasonId`,
`modelKey`, optional archive/transcript paths, `failed`, `failureClass`,
`replacementOfRunId` - **no seed field**. The only caller that fills `sameSeed`
is `assertReplacementChain` (retention.ts:99-111), which passes
`sameSeed: failed.seasonId === replacement.seasonId` - a season-identity
comparison, not a seed comparison. So the "same seed" rule is enforced only
when the caller supplies a truthful boolean.

## Where it is enforced for real

`src/farmbench/season/reports.ts#assertReplacementEvidence` (reports.ts:643-681)
reads `SeasonModelAttempt.seed` for both attempts and throws when they differ
(677-679), after calling `assertReplacementChain`. That path is used by
`writeSeasonReport` when attempts are supplied.

## Other consumers

`indexRetainedEvidence`/`discoverRetainedEvidence` are the index and discovery
helpers; `discoverRetainedEvidence` refuses a record with no bytes
(retention.ts:54-67).
