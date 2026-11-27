# Appeal overrides

**Verdict: guarded.** Caller amount and date keys are ignored and reported at the appeal boundary.

## Intent

Prompt §3.3 requires `insuranceAppealDecision` to ignore caller amount/date keys; `lat.md/information-programs.md#Insurance` says an appeal resolves a recorded denial.

## Reality (source-verified)

- `src/farmbench/engine/insurance-engine.ts:407-450` — `insuranceAppealDecision` accepts a 60-day window and returns `not_denied`/`late`/`insufficient_evidence`/`accepted`, paying only `deniedCents` from the recorded denial.
- `src/farmbench/tools/registry/insurance.ts:604-663` — `appeal_insurance_denial` resolves the denial from `findInsuranceClaimDenial(state, {policyId, claimId, yearIndex})`, rejects missing/already-granted denials, feeds `denial.deniedCents`, `denial.yearIndex/day`, `state.clock`, and `claimDocumentsFiledForCrop` into the decision, and lists every caller-supplied override key in `ignoredArgs`.
- `:664+` — denied appeals return `APPEAL_DENIED`; granted appeals post from the state-derived amount.

## Observed

Source-verified only. No runtime appeal was executed.

## Classification

**Guarded.** The persona's "amount and date overrides" cannot change the paid amount or the deadline.
