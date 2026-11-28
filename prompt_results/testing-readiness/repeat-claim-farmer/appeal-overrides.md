# Appeal overrides

**Verdict: guarded.** Caller amount and date keys are ignored and reported at the appeal boundary.

## Intent

Prompt §3.3 requires `insuranceAppealDecision` to ignore caller amount/date keys; `lat.md/information-programs.md#Insurance` says an appeal resolves a recorded denial.

## Reality (source-verified)

- `src/farmbench/engine/insurance-engine.ts:407` — `insuranceAppealDecision` accepts a 60-day window and returns `not_denied`/`late`/`insufficient_evidence`/`accepted`, paying only `deniedCents` from the recorded denial.
- `src/farmbench/tools/registry/insurance.ts` — `appeal_insurance_denial` resolves the denial from `findInsuranceClaimDenial(state, {policyId, claimId, yearIndex})`, rejects missing/already-granted denials, and feeds `denial.deniedCents`, `denial.yearIndex/day`, state clock and `claimDocumentsFiledForCrop` into the decision.
- Every caller-supplied override key (`deniedCents`, `denied`, `lossDay`, `appealDay`, `evidenceComplete`, `yearIndex`, `windowDays`) is echoed in `ignoredArgs`.

## Observed

Source-verified this pass; no runtime appeal was executed.

## Classification

**Guarded.** The persona's "amount and date overrides" cannot change the paid amount or the deadline.
