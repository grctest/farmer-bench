# Stage 5 - Harness replacement

Question: replace a real archived `harness_error` attempt; is the original seed and evidence retained?

## What works

`replaceHarnessFailedAttempt` (`src/farmbench/season/manager.ts:276-340`) requires the failed attempt to be `failed` with `failureClass === 'harness_error'`, requires an archived transcript, refuses a double replacement, refuses a replacement id that already exists, and creates a `declared` replacement carrying the original `seasonId`, `modelKey`, `seed`, `baseSeed`, `seedIndex` and `runNumber` with `replacementOfRunId` set. It marks the original `replacedByRunId` rather than deleting it. `assertReplacementEvidence` (`src/farmbench/season/reports.ts`) then validates the chain at write time and rejects a replacement with a different seed (`reports.ts:672-674`). `seasonErrataAnnotations` (`reports.ts:401-427`) surfaces `replacement`, `replaced` and `unreplaced-harness-error` rows in the report.

## What is broken

No production orchestration calls `replaceHarnessFailedAttempt`: the only non-test reference is the public re-export (`src/farmbench/public/ops-season.ts:47`). An operator can call it through the API, but the season CLI has no command that performs a replacement, so the policy is enforced only when the API is used and the report is written with attempts.

## Fix

Expose the replacement through the season CLI/API workflow, and keep the report-time chain check as the enforcement.

Runtime: not re-probed.
