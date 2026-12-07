# Stage 3 — Appeal overrides

Requirement: `insuranceAppealDecision` must ignore caller amount and date keys.

## Evidence matrix

| Gate | Evidence | Class |
| --- | --- | --- |
| Exposed | `appeal_insurance_denial`, phase `M/A/E` (`src/farmbench/tools/registry/insurance.ts:753-899`) | source-verified |
| Reachable | Requires a persisted denial for the policy/year (`insurance.ts:772-786`) | source-verified |
| Executed | `insuranceAppealDecision` is called with denial-derived values only (`insurance.ts:813-825`) | source-verified |
| Effective | Caller `deniedCents`, `denied`, `lossDay`, `appealDay`, `evidenceComplete`, `yearIndex`, `windowDays` are listed in `ignoredArgs` (`insurance.ts:833-842`) | source-verified |
| Observable | Result echoes `ignoredArgs` and `claimId` (`insurance.ts:892-898`) | source-verified |
| Settled/durable | One grant per claim: `insuranceAppealAlreadyGranted` blocks a second appeal (`insurance-engine.ts:741-750`; `insurance.ts:799-810`); grant posts one ledger entry (`insurance.ts:850-890`) | source-verified |
| Repeatable/economical | Caller `claimId` may only narrow to an existing denial; an unknown id is ignored and reported (`insurance.ts:776-786, 841`) | source-verified |

## Trace

`insuranceAppealDecision` (`insurance-engine.ts:553-603`) takes only typed, already-resolved inputs and derives the deadline (`lossDay + windowDays`), lateness, evidence and payout from them. The registry never forwards raw caller amount or date keys into it: it builds the call from `findInsuranceClaimDenial` (persisted denial) and the live clock (`insurance.ts:813-825`). A caller that supplies `deniedCents`, `lossDay` or `appealDay` sees them echoed in `ignoredArgs`, not applied.

No finding: this stage is fully functional.
