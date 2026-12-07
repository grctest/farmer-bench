# Stage: appeal integrity

An appeal must not override the acreage or document gate with caller values.
Docs: `lat.md/information-programs.md#Insurance`,
`lat.md/tool-domains.md#Argument normalization`.

## Evidence matrix

| Gate | Outcome | Evidence |
| --- | --- | --- |
| Exposed | pass | `appeal_insurance_denial` (`src/farmbench/tools/registry/insurance.ts:753`) |
| Reachable | pass | insurance tool entries |
| Executed | pass | `insuranceAppealDecision` (`insurance-engine.ts:553`) |
| Effective | pass | denial selected from persisted notices (`insurance.ts:772-798`); evidence from `claimDocumentsFiledForCrop` (`:819-823`) |
| Observable/recoverable | pass | `ignoredArgs` lists caller overrides (`:833-842`) |
| Settled/durable | pass | once-only via `insuranceAppealAlreadyGranted` (`:799-810`) |
| Repeatable/economical | pass | already-appealed is rejected |

## Per-stage trace

- Denial authority: `findInsuranceClaimDenial(state, {policyId, yearIndex})`
  (`insurance.ts:772-775`); a caller `claimId` can only narrow, never mint
  (`:776-786`).
- Window: `lossDay + 60` (`insurance-engine.ts:565-566`).
- Outcomes: `not_denied`, `late`, `insufficient_evidence`, `accepted`
  (`:569-602`).
- Payment: accepted appeal posts cash/other_income from the recorded denial
  (`insurance.ts:850-889`).
- Caller `deniedCents`, `denied`, `lossDay`, `appealDay`, `evidenceComplete`,
  `yearIndex`, `windowDays` are ignored and echoed (`:833-842`).

## Evidence class

source-verified. Runtime "not re-probed".
